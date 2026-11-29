import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import db from './db.js';
import { hashPassword, verifyPassword, signToken, requireAdmin, anonymize } from './auth.js';
import { notify, describeChannels } from './notify.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

/* ------------------------------------------------------------------ */
/* Basic hardening                                                     */
/* ------------------------------------------------------------------ */

app.disable('x-powered-by');

// If the API runs behind a reverse proxy (Nginx, Render, etc.), set TRUST_PROXY=1
// so rate limiting sees the visitor's real IP instead of the proxy's.
if (process.env.TRUST_PROXY) {
  const n = Number(process.env.TRUST_PROXY);
  app.set('trust proxy', Number.isNaN(n) ? process.env.TRUST_PROXY : n);
}

app.use(helmet());

// Only your own website(s) may call this API from a browser.
// Set CORS_ORIGINS="https://yourdomain.com,https://www.yourdomain.com" in production.
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // No Origin header = same-origin request, curl, or server-to-server: allow.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    }
  })
);

app.use(express.json({ limit: '100kb' }));

/* ------------------------------------------------------------------ */
/* Rate limiting                                                       */
/* ------------------------------------------------------------------ */

const limiterBase = { standardHeaders: true, legacyHeaders: false };

const apiLimiter = rateLimit({
  ...limiterBase,
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: { error: 'Too many requests. Please slow down.' }
});

const loginLimiter = rateLimit({
  ...limiterBase,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Too many failed login attempts. Try again in 15 minutes.' }
});

// Public forms (orders, quotes, messages): stops spam floods.
const publicFormLimiter = rateLimit({
  ...limiterBase,
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: { error: 'Too many submissions from this connection. Please try again later.' }
});

app.use('/api', apiLimiter);

/* ------------------------------------------------------------------ */
/* Validation helpers                                                  */
/* ------------------------------------------------------------------ */

const ORDER_STATUSES = ['Pending', 'In Fabrication', 'Ready for Pickup / Delivery', 'Completed', 'Cancelled'];
const QUOTE_STATUSES = ['New', 'Contacted', 'Site Visit Scheduled', 'Quoted', 'Declined'];
const FULFILLMENT_TYPES = ['pickup', 'delivery'];
const PAYMENT_METHODS = ['MTN Mobile Money', 'Airtel Money', 'Bank Transfer', 'Cash on Pickup'];
const DELIVERY_FEE_UGX = 50000; // must match the fee shown in the cart
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

/** Returns a trimmed string, or null if it is missing / the wrong type / too long. */
function cleanStr(value, max, { required = false, fallback = '' } = {}) {
  if (value === undefined || value === null || value === '') {
    return required ? null : fallback;
  }
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (required && !v) return null;
  if (v.length > max) return null;
  return v;
}

function newId(prefix) {
  return `${prefix}-${crypto.randomInt(100000, 1000000)}`;
}

function safeJsonParse(text, fallback) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ */
/* Uploads (admin only)                                                */
/* ------------------------------------------------------------------ */

const uploadDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR, 'uploads')
  : path.resolve(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Uploaded files can never run scripts in the browser: they are served as inert
// downloads/media with a locked-down Content-Security-Policy and nosniff.
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; media-src 'self'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(uploadDir, { dotfiles: 'deny', index: false })
);

// SVG is intentionally NOT allowed: SVG files can contain scripts.
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const VIDEO_EXTS = ['.mp4', '.webm', '.mov'];
const ALLOWED_EXTS = [...IMAGE_EXTS, ...VIDEO_EXTS];
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    // Random name; never trust the client-supplied name.
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      return cb(new Error('Supported file types: JPG, PNG, WEBP, GIF, MP4, WEBM, MOV'));
    }
    if (!/^(image|video)\//.test(file.mimetype)) {
      return cb(new Error('Only image and video files are allowed.'));
    }
    cb(null, true);
  }
});

/** Check the real file contents (magic bytes), not just the name. */
function fileMatchesExtension(filePath, ext) {
  const buf = Buffer.alloc(16);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buf, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }
  const ascii = (a, b) => buf.toString('latin1', a, b);
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.png':
      return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case '.gif':
      return ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a';
    case '.webp':
      return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
    case '.mp4':
    case '.mov':
      return ascii(4, 8) === 'ftyp';
    case '.webm':
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    default:
      return false;
  }
}

/* ------------------------------------------------------------------ */
/* Health check                                                        */
/* ------------------------------------------------------------------ */

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

/* ------------------------------------------------------------------ */
/* Admin authentication                                                */
/* ------------------------------------------------------------------ */

// Used so that "unknown user" and "wrong password" take the same time.
const DUMMY_HASH = hashPassword(crypto.randomBytes(8).toString('hex'));

app.post('/api/admin/login', loginLimiter, (req, res) => {
  try {
    const username = cleanStr(req.body?.username, 100, { required: true });
    const password = typeof req.body?.password === 'string' ? req.body.password : null;
    if (!username || !password || password.length > 200) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
    const ok = verifyPassword(password, user ? user.password : DUMMY_HASH);

    if (!user || !ok) {
      return res.status(401).json({ error: 'Invalid username or password. Access denied.' });
    }

    db.prepare("UPDATE admin_users SET last_login = datetime('now') WHERE id = ?").run(user.id);

    res.json({
      success: true,
      user: { username: user.username, name: user.name, role: user.role },
      token: signToken({ sub: user.id, username: user.username })
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during authentication.' });
  }
});

app.post('/api/admin/change-password', requireAdmin, loginLimiter, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ error: 'Current and new password are required.' });
    }
    if (newPassword.length < 10 || newPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be 10 to 128 characters.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'New password must be different.' });
    }

    const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.admin.id);
    if (!user || !verifyPassword(currentPassword, user.password)) {
      return res.status(401).json({ error: 'Incorrect current password.' });
    }

    db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

/* ------------------------------------------------------------------ */
/* Media (admin only)                                                  */
/* ------------------------------------------------------------------ */

app.post('/api/upload', requireAdmin, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) return next(err);
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file was provided for upload.' });
      }
      const ext = path.extname(req.file.filename).toLowerCase();
      const filePath = path.join(uploadDir, req.file.filename);

      if (!fileMatchesExtension(filePath, ext)) {
        fs.unlinkSync(filePath);
        return res.status(400).json({ error: 'File contents do not match its type. Upload rejected.' });
      }

      res.json({
        success: true,
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        originalName: path.basename(req.file.originalname),
        size: req.file.size,
        mimeType: req.file.mimetype,
        type: VIDEO_EXTS.includes(ext) ? 'video' : 'image',
        message: 'Media uploaded successfully.'
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'File upload failed.' });
    }
  });
});

app.get('/api/media', requireAdmin, (req, res) => {
  try {
    const media = fs
      .readdirSync(uploadDir)
      .filter((file) => !file.startsWith('.') && ALLOWED_EXTS.includes(path.extname(file).toLowerCase()))
      .map((file) => {
        const stat = fs.statSync(path.join(uploadDir, file));
        const ext = path.extname(file).toLowerCase();
        return {
          filename: file,
          url: `/uploads/${file}`,
          size: stat.size,
          createdAt: stat.birthtime || stat.mtime,
          type: VIDEO_EXTS.includes(ext) ? 'video' : 'image'
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(media);
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Failed to list media files.' });
  }
});

app.delete('/api/media/:filename', requireAdmin, (req, res) => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(uploadDir, filename);

    if (filename.startsWith('.') || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found.' });
    }
    fs.unlinkSync(filePath);
    res.json({ success: true, message: `File ${filename} deleted successfully.` });
  } catch (error) {
    console.error('Error deleting media:', error);
    res.status(500).json({ error: 'Failed to delete file.' });
  }
});

/* ------------------------------------------------------------------ */
/* Visitor counter (anonymous, no cookies, no IP addresses stored)     */
/* ------------------------------------------------------------------ */

const TZ_HOURS = Number(process.env.TZ_OFFSET_HOURS ?? 3); // 3 = East Africa Time (Uganda)
const dayString = (offsetDays = 0) =>
  new Date(Date.now() + TZ_HOURS * 3600e3 + offsetDays * 864e5).toISOString().slice(0, 10);

// Forget visit rows older than ~13 months.
db.prepare('DELETE FROM visits WHERE day < ?').run(dayString(-400));

const BOT_RE = /bot|crawl|spider|slurp|preview|monitor|uptime|headless|lighthouse|curl|wget|python|axios|node-fetch|go-http|java\//i;

const visitLimiter = rateLimit({
  ...limiterBase,
  windowMs: 60 * 60 * 1000,
  limit: 60,
  message: { error: 'Too many requests.' }
});

app.post('/api/visit', visitLimiter, (req, res) => {
  try {
    const ua = String(req.headers['user-agent'] || '');
    const visitPath = cleanStr(req.body?.path, 200);
    if (!ua || BOT_RE.test(ua) || visitPath === null || !visitPath.startsWith('/') || visitPath.startsWith('/admin')) {
      return res.status(204).end();
    }

    let referrer = 'direct';
    const ref = cleanStr(req.body?.referrer, 300);
    if (ref) {
      try {
        const host = new URL(ref).hostname.replace(/^www\./, '');
        if (host && host !== req.hostname.replace(/^www\./, '')) referrer = host.slice(0, 100);
      } catch {
        /* not a valid URL: treat as direct */
      }
    }

    const day = dayString();
    db.prepare('INSERT INTO visits (day, visitor, path, device, referrer) VALUES (?, ?, ?, ?, ?)').run(
      day,
      anonymize(day, req.ip, ua),
      visitPath,
      /mobi|android|iphone|ipad/i.test(ua) ? 'mobile' : 'desktop',
      referrer
    );
    res.status(204).end();
  } catch (error) {
    console.error('Visit log error:', error);
    res.status(204).end(); // never bother the visitor
  }
});

app.get('/api/admin/visits', requireAdmin, (req, res) => {
  try {
    const since = dayString(-29);
    const rows = db
      .prepare('SELECT day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM visits WHERE day >= ? GROUP BY day')
      .all(since);
    const byDay = new Map(rows.map((r) => [r.day, r]));

    const daily = [];
    for (let i = -29; i <= 0; i++) {
      const d = dayString(i);
      const r = byDay.get(d);
      daily.push({ day: d, visitors: r ? Number(r.visitors) : 0, views: r ? Number(r.views) : 0 });
    }
    const sum = (list, k) => list.reduce((a, b) => a + b[k], 0);

    res.json({
      today: daily[daily.length - 1],
      last7: { visitors: sum(daily.slice(-7), 'visitors'), views: sum(daily.slice(-7), 'views') },
      last30: { visitors: sum(daily, 'visitors'), views: sum(daily, 'views') },
      daily,
      devices: db
        .prepare('SELECT device AS name, COUNT(*) AS count FROM visits WHERE day >= ? GROUP BY device ORDER BY count DESC')
        .all(since)
        .map((r) => ({ name: r.name, count: Number(r.count) })),
      referrers: db
        .prepare('SELECT referrer AS name, COUNT(*) AS count FROM visits WHERE day >= ? GROUP BY referrer ORDER BY count DESC LIMIT 8')
        .all(since)
        .map((r) => ({ name: r.name, count: Number(r.count) }))
    });
  } catch (error) {
    console.error('Error fetching visits:', error);
    res.status(500).json({ error: 'Failed to retrieve visitor statistics' });
  }
});

/* ------------------------------------------------------------------ */
/* Dashboard stats (admin only)                                        */
/* ------------------------------------------------------------------ */

app.get('/api/stats', requireAdmin, (req, res) => {
  try {
    const totalOrdersRow = db.prepare('SELECT COUNT(*) as count, SUM(total_amount) as totalRevenue FROM orders').get();
    const activeOrdersRow = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status != 'Completed' AND status != 'Cancelled'").get();
    const pendingQuotesRow = db.prepare("SELECT COUNT(*) as count FROM quotes WHERE status = 'New' OR status = 'Site Visit Scheduled'").get();
    const unreadMessagesRow = db.prepare("SELECT COUNT(*) as count FROM messages WHERE status = 'Unread'").get();
    const totalProductsRow = db.prepare('SELECT COUNT(*) as count FROM products WHERE is_active = 1').get();

    res.json({
      totalOrders: totalOrdersRow.count || 0,
      totalRevenue: totalOrdersRow.totalRevenue || 0,
      activeOrders: activeOrdersRow.count || 0,
      pendingQuotes: pendingQuotesRow.count || 0,
      unreadMessages: unreadMessagesRow.count || 0,
      totalProducts: totalProductsRow.count || 0
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to retrieve stats' });
  }
});

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

// Public: the storefront catalogue.
app.get('/api/products', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY created_at DESC').all();
    const products = rows.map((r) => ({
      ...r,
      isQuoteBased: Boolean(r.is_quote_based),
      priceFormatted: r.price_formatted,
      materialGauge: r.material_gauge,
      fallbackIcon: r.fallback_icon,
      shortDescription: r.short_description,
      fullDescription: r.full_description,
      specifications: r.specifications ? safeJsonParse(r.specifications, []) : [],
      // Up to 3 photos; older products without a list fall back to their single image.
      images: (() => {
        const list = safeJsonParse(r.images, []);
        const clean = Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
        return clean.length ? clean : (r.image ? [r.image] : []);
      })()
    }));
    res.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// Images must be one of our own files, never an arbitrary external URL.
const IMAGE_PATH_RE = /^\/(uploads|images\/products)\/[A-Za-z0-9._-]{1,200}$/;

app.put('/api/products/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { price, priceFormatted, name, materialGauge, image, images, is_active } = req.body || {};

    if (price !== undefined && (!Number.isInteger(price) || price < 0 || price > 1_000_000_000)) {
      return res.status(400).json({ error: 'Price must be a whole number of UGX (0 to 1,000,000,000).' });
    }
    if (is_active !== undefined && ![0, 1].includes(is_active)) {
      return res.status(400).json({ error: 'is_active must be 0 or 1.' });
    }
    if (image !== undefined && !(typeof image === 'string' && IMAGE_PATH_RE.test(image))) {
      return res.status(400).json({ error: 'Image must be a file in /uploads or /images/products.' });
    }
    let imagesJson;
    let firstImage = image;
    if (images !== undefined) {
      if (!Array.isArray(images) || images.length > 3 || !images.every((x) => typeof x === 'string' && IMAGE_PATH_RE.test(x))) {
        return res.status(400).json({ error: 'Send up to 3 photos, each a file in /uploads or /images/products.' });
      }
      imagesJson = JSON.stringify(images);
      if (images.length) firstImage = images[0]; // keeps the single "main picture" in step
    }
    const pf = priceFormatted === undefined ? undefined : cleanStr(priceFormatted, 100, { required: true });
    const nm = name === undefined ? undefined : cleanStr(name, 200, { required: true });
    const mg = materialGauge === undefined ? undefined : cleanStr(materialGauge, 300, { required: true });
    if (pf === null || nm === null || mg === null) {
      return res.status(400).json({ error: 'Invalid text field.' });
    }

    const result = db
      .prepare(`
        UPDATE products SET
          price = COALESCE(?, price),
          price_formatted = COALESCE(?, price_formatted),
          name = COALESCE(?, name),
          material_gauge = COALESCE(?, material_gauge),
          image = COALESCE(?, image),
          images = COALESCE(?, images),
          is_active = COALESCE(?, is_active)
        WHERE id = ?
      `)
      .run(price, pf, nm, mg, firstImage, imagesJson, is_active, id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ success: true, message: `Product ${id} updated in database.` });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.patch('/api/products/:id/media', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { image } = req.body || {};

    if (typeof image !== 'string' || !IMAGE_PATH_RE.test(image)) {
      return res.status(400).json({ error: 'Image must be a file in /uploads or /images/products.' });
    }

    const result = db.prepare('UPDATE products SET image = ?, images = ? WHERE id = ?').run(image, JSON.stringify([image]), id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ success: true, message: `Product ${id} media updated.` });
  } catch (error) {
    console.error('Error updating product media:', error);
    res.status(500).json({ error: 'Failed to update product media in database.' });
  }
});

/* ------------------------------------------------------------------ */
/* Home slideshow (up to 5 pictures) and Past Projects                 */
/* ------------------------------------------------------------------ */

const UPLOAD_PATH_RE = /^\/uploads\/[A-Za-z0-9._-]{1,200}$/;
const isImageFile = (p) => /\.(jpe?g|png|webp|gif)$/i.test(p);

function readHero() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'hero_slides'").get();
  const list = row ? safeJsonParse(row.value, []) : [];
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
}

// Public: pictures for the home page slideshow.
app.get('/api/hero', (req, res) => {
  res.json({ slides: readHero() });
});

// Admin: replace the whole slideshow (0 to 5 pictures, in order).
app.put('/api/hero', requireAdmin, (req, res) => {
  const slides = req.body?.slides;
  if (!Array.isArray(slides) || slides.length > 5 ||
      !slides.every((x) => typeof x === 'string' && UPLOAD_PATH_RE.test(x) && isImageFile(x))) {
    return res.status(400).json({ error: 'Send up to 5 pictures (jpg, png, webp or gif) uploaded through the admin.' });
  }
  db.prepare("INSERT INTO settings (key, value) VALUES ('hero_slides', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(JSON.stringify(slides));
  res.json({ success: true, slides });
});

function projectRow(r) {
  const images = safeJsonParse(r.images, []);
  return {
    id: r.id,
    title: r.title,
    location: r.location || '',
    description: r.description || '',
    completed: r.completed || '',
    images: Array.isArray(images) ? images : [],
    createdAt: r.created_at
  };
}

// Public: past projects the admin has posted (newest first).
app.get('/api/projects', (req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY created_at DESC, rowid DESC').all();
  res.json(rows.map(projectRow));
});

function validateProject(body) {
  const title = cleanStr(body?.title, 120, { required: true });
  const location = cleanStr(body?.location, 120);
  const description = cleanStr(body?.description, 1000);
  const completed = cleanStr(body?.completed, 40);
  const images = body?.images;
  if (title === null || location === null || description === null || completed === null) {
    return { error: 'Please give a title (up to 120 characters); other fields must be short text.' };
  }
  if (!Array.isArray(images) || images.length < 1 || images.length > 10 ||
      !images.every((x) => typeof x === 'string' && UPLOAD_PATH_RE.test(x) && isImageFile(x))) {
    return { error: 'Add between 1 and 10 pictures (jpg, png, webp or gif) uploaded through the admin.' };
  }
  return { value: { title, location, description, completed, images: JSON.stringify(images) } };
}

app.post('/api/projects', requireAdmin, (req, res) => {
  const v = validateProject(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const id = newId('PRJ');
  db.prepare('INSERT INTO projects (id, title, location, description, completed, images) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, v.value.title, v.value.location, v.value.description, v.value.completed, v.value.images);
  res.status(201).json(projectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(id)));
});

app.put('/api/projects/:id', requireAdmin, (req, res) => {
  const v = validateProject(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const r = db.prepare('UPDATE projects SET title = ?, location = ?, description = ?, completed = ?, images = ? WHERE id = ?')
    .run(v.value.title, v.value.location, v.value.description, v.value.completed, v.value.images, req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Project not found.' });
  res.json(projectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)));
});

app.delete('/api/projects/:id', requireAdmin, (req, res) => {
  const r = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Project not found.' });
  res.json({ success: true });
});

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

app.get('/api/orders', requireAdmin, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    res.json(rows.map((r) => ({ ...r, items: safeJsonParse(r.items || '[]', []) })));
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// Public: customers place orders. Prices and totals are ALWAYS calculated here
// from the product table; any price sent by the browser is ignored.
app.post('/api/orders', publicFormLimiter, (req, res) => {
  try {
    const body = req.body || {};

    const customer_name = cleanStr(body.customer_name, 100, { required: true });
    const customer_phone = cleanStr(body.customer_phone, 20, { required: true });
    const delivery_address = cleanStr(body.delivery_address, 300);
    const notes = cleanStr(body.notes, 1000);
    const fulfillment_type = body.fulfillment_type ?? 'pickup';
    const payment_method = body.payment_method ?? 'MTN Mobile Money';

    if (!customer_name || !customer_phone) {
      return res.status(400).json({ error: 'Customer name and phone are required.' });
    }
    if (!PHONE_RE.test(customer_phone)) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    if (delivery_address === null || notes === null) {
      return res.status(400).json({ error: 'Address or notes are too long.' });
    }
    if (!FULFILLMENT_TYPES.includes(fulfillment_type)) {
      return res.status(400).json({ error: 'Invalid fulfillment type.' });
    }
    if (!PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json({ error: 'Invalid payment method.' });
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return res.status(400).json({ error: 'Your cart must contain between 1 and 50 items.' });
    }

    const getProduct = db.prepare('SELECT id, name, price, is_quote_based FROM products WHERE id = ? AND is_active = 1');
    const lines = [];
    let subtotal = 0;

    for (const item of body.items) {
      const qty = item?.quantity;
      if (typeof item?.id !== 'string' || !Number.isInteger(qty) || qty < 1 || qty > 100) {
        return res.status(400).json({ error: 'Invalid item in cart.' });
      }
      const product = getProduct.get(item.id);
      if (!product) {
        return res.status(400).json({ error: 'One of the products is no longer available.' });
      }
      if (product.is_quote_based) {
        return res.status(400).json({ error: `"${product.name}" needs a custom quote, not a cart order.` });
      }
      lines.push({ id: product.id, name: product.name, price: product.price, quantity: qty });
      subtotal += product.price * qty;
    }

    const delivery_fee = fulfillment_type === 'delivery' ? DELIVERY_FEE_UGX : 0;
    const total_amount = subtotal + delivery_fee;

    const insert = db.prepare(`
      INSERT INTO orders (
        id, customer_name, customer_phone, delivery_address,
        fulfillment_type, payment_method, subtotal, delivery_fee,
        total_amount, status, notes, items, created_at
      ) VALUES (
        @id, @customer_name, @customer_phone, @delivery_address,
        @fulfillment_type, @payment_method, @subtotal, @delivery_fee,
        @total_amount, 'Pending', @notes, @items, datetime('now')
      )
    `);

    let id;
    for (let attempt = 0; attempt < 5; attempt++) {
      id = newId('LMW');
      try {
        insert.run({
          id,
          customer_name,
          customer_phone,
          delivery_address,
          fulfillment_type,
          payment_method,
          subtotal,
          delivery_fee,
          total_amount,
          notes,
          items: JSON.stringify(lines)
        });
        notify(`New order ${id} - UGX ${total_amount.toLocaleString('en-US')}`, [
          `Order: ${id}`,
          `Customer: ${customer_name}`,
          `Phone: ${customer_phone}`,
          `Fulfilment: ${fulfillment_type}${delivery_address ? ' - ' + delivery_address : ''}`,
          `Payment: ${payment_method}`,
          '',
          ...lines.map((l) => `- ${l.quantity} x ${l.name} (UGX ${l.price.toLocaleString('en-US')})`),
          '',
          `Delivery fee: UGX ${delivery_fee.toLocaleString('en-US')}`,
          `Total: UGX ${total_amount.toLocaleString('en-US')}`,
          ...(notes ? ['', `Notes: ${notes}`] : [])
        ]);
        return res.status(201).json({
          success: true,
          orderId: id,
          subtotal,
          deliveryFee: delivery_fee,
          total: total_amount,
          message: 'Order saved successfully.'
        });
      } catch (e) {
        if (!String(e.message).includes('UNIQUE')) throw e; // only retry on an ID collision
      }
    }
    throw new Error('Could not generate a unique order ID');
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to save order to database' });
  }
});

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, message: `Order ${id} status updated to ${status}.` });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

app.delete('/api/orders/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, message: `Order ${id} deleted.` });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ error: 'Failed to delete order' });
  }
});

/* ------------------------------------------------------------------ */
/* Quotes                                                              */
/* ------------------------------------------------------------------ */

app.get('/api/quotes', requireAdmin, (req, res) => {
  try {
    res.json(db.prepare('SELECT * FROM quotes ORDER BY created_at DESC').all());
  } catch (error) {
    console.error('Error fetching quotes:', error);
    res.status(500).json({ error: 'Failed to retrieve quotes' });
  }
});

app.post('/api/quotes', publicFormLimiter, (req, res) => {
  try {
    const body = req.body || {};
    const fields = {
      customer_name: cleanStr(body.customer_name, 100, { fallback: 'Anonymous' }),
      customer_phone: cleanStr(body.customer_phone, 20, { fallback: 'N/A' }),
      project_type: cleanStr(body.project_type, 150, { required: true }),
      metal_type: cleanStr(body.metal_type, 150, { fallback: 'Heavy-Gauge Mild Steel' }),
      dimensions: cleanStr(body.dimensions, 300, { fallback: 'To be measured on site' }),
      finish: cleanStr(body.finish, 200, { fallback: 'Red Oxide Primer' }),
      location: cleanStr(body.location, 200, { fallback: 'Kampala' }),
      notes: cleanStr(body.notes, 1000),
      // Informational label shown to the admin only; it is never used for billing.
      estimated_price: cleanStr(body.estimated_price, 100, { fallback: 'Pending Review' })
    };

    if (!fields.project_type) {
      return res.status(400).json({ error: 'Project type is required.' });
    }
    if (Object.values(fields).includes(null)) {
      return res.status(400).json({ error: 'One of the fields is invalid or too long.' });
    }
    if (!['N/A', 'Via WhatsApp'].includes(fields.customer_phone) && !PHONE_RE.test(fields.customer_phone)) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }

    const insert = db.prepare(`
      INSERT INTO quotes (
        id, customer_name, customer_phone, project_type,
        metal_type, dimensions, finish, location,
        notes, estimated_price, status, created_at
      ) VALUES (
        @id, @customer_name, @customer_phone, @project_type,
        @metal_type, @dimensions, @finish, @location,
        @notes, @estimated_price, 'New', datetime('now')
      )
    `);

    for (let attempt = 0; attempt < 5; attempt++) {
      const id = newId('QTE');
      try {
        insert.run({ id, ...fields });
        notify(`New quote request ${id}`, [
          `Quote: ${id}`,
          `Customer: ${fields.customer_name}`,
          `Phone: ${fields.customer_phone}`,
          `Project: ${fields.project_type}`,
          `Metal: ${fields.metal_type}`,
          `Size: ${fields.dimensions}`,
          `Finish: ${fields.finish}`,
          `Location: ${fields.location}`,
          ...(fields.notes ? [`Notes: ${fields.notes}`] : [])
        ]);
        return res.status(201).json({
          success: true,
          quoteId: id,
          message: 'Custom fabrication quote recorded in database.'
        });
      } catch (e) {
        if (!String(e.message).includes('UNIQUE')) throw e;
      }
    }
    throw new Error('Could not generate a unique quote ID');
  } catch (error) {
    console.error('Error creating quote:', error);
    res.status(500).json({ error: 'Failed to save quote request' });
  }
});

app.patch('/api/quotes/:id/status', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!QUOTE_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const result = db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json({ success: true, message: `Quote ${id} updated to ${status}.` });
  } catch (error) {
    console.error('Error updating quote status:', error);
    res.status(500).json({ error: 'Failed to update quote status' });
  }
});

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

app.get('/api/messages', requireAdmin, (req, res) => {
  try {
    res.json(db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all());
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to retrieve messages' });
  }
});

app.post('/api/messages', publicFormLimiter, (req, res) => {
  try {
    const body = req.body || {};
    const name = cleanStr(body.name, 100, { required: true });
    const phone = cleanStr(body.phone, 20, { required: true });
    const service = cleanStr(body.service, 100, { fallback: 'General Inquiries' });
    const message = cleanStr(body.message, 2000, { required: true });

    if (!name || !phone || !message) {
      return res.status(400).json({ error: 'Name, phone, and message are required.' });
    }
    if (service === null || !PHONE_RE.test(phone)) {
      return res.status(400).json({ error: 'Please check your phone number and details.' });
    }

    const info = db
      .prepare(`
        INSERT INTO messages (name, phone, service, message, status, created_at)
        VALUES (?, ?, ?, ?, 'Unread', datetime('now'))
      `)
      .run(name, phone, service, message);

    notify(`New message from ${name.slice(0, 60)}`, [
      `From: ${name}`,
      `Phone: ${phone}`,
      `About: ${service}`,
      '',
      message
    ]);
    res.status(201).json({
      success: true,
      messageId: Number(info.lastInsertRowid),
      message: 'Message stored in database.'
    });
  } catch (error) {
    console.error('Error saving message:', error);
    res.status(500).json({ error: 'Failed to save message' });
  }
});

/* ------------------------------------------------------------------ */
/* Error handling                                                      */
/* ------------------------------------------------------------------ */

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

/* ------------------------------------------------------------------ */
/* Production: serve the built website (run `npm run build` first)     */
/* ------------------------------------------------------------------ */

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  // Any other page address returns the single-page app.
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    // A missing file (e.g. an image) must be a real 404, not the home page.
    if (/\.[a-z0-9]{1,8}$/i.test(req.path)) return res.status(404).end();
    // Keep the private admin address out of search engines.
    if (req.path.replace(/\/+$/, '') === '/admin') res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(path.join(distDir, 'index.html'));
  });
  console.log('Serving website from dist/');
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (50MB maximum).' : 'Upload failed.';
    return res.status(400).json({ error: msg });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request is too large.' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }
  if (err?.message && /^(Supported file types|Only image and video)/.test(err.message)) {
    return res.status(400).json({ error: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Lutwama Metal Works Backend API running at http://localhost:${PORT}`);
  console.log(`Order alerts: ${describeChannels()}`);
});
