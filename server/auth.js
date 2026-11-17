import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ---------- Password hashing (scrypt, built into Node) ---------- */

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function isHashed(stored) {
  return typeof stored === 'string' && stored.startsWith('scrypt$');
}

export function verifyPassword(password, stored) {
  if (!isHashed(stored) || typeof password !== 'string') return false;
  const [, saltHex, hashHex] = stored.split('$');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

/* ---------- Signing secret ---------- */
// Use TOKEN_SECRET from the environment if set. Otherwise generate one once
// and keep it in server/database/.token_secret (never commit this file).

function loadSecret() {
  if (process.env.TOKEN_SECRET && process.env.TOKEN_SECRET.length >= 32) {
    return process.env.TOKEN_SECRET;
  }
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR, 'database')
    : path.join(__dirname, 'database');
  const secretPath = path.join(dataDir, '.token_secret');
  try {
    return fs.readFileSync(secretPath, 'utf8').trim();
  } catch {
    const secret = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    fs.writeFileSync(secretPath, secret, { mode: 0o600 });
    return secret;
  }
}

const SECRET = loadSecret();
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

/* ---------- Signed tokens (HMAC-SHA256, JWT-like) ---------- */

const b64url = (buf) => Buffer.from(buf).toString('base64url');

export function signToken(payload) {
  const body = b64url(JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS }));
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest();
  let given;
  try {
    given = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/* ---------- Express middleware ---------- */

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload || !payload.sub) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  req.admin = { id: payload.sub, username: payload.username };
  next();
}

/* ---------- Anonymous visitor id ---------- */
// One-way keyed hash. Visitors are never stored as IP addresses, and because the
// day is part of the input, the same person cannot be linked from one day to the next.
export function anonymize(...parts) {
  return crypto.createHmac('sha256', SECRET).update(parts.join('|')).digest('hex').slice(0, 24);
}
