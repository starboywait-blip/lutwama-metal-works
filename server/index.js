import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import db from './db.js';
import { hashPassword, verifyPassword, signToken, verifyToken, anonymize } from './auth.js';
import { notify, describeChannels, startNotifications, queueCounts } from './notify.js';
import { publicPage, siteOrigin, sitemap, robots, publicProduct } from './seo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' || process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
const versionOf = password => crypto.createHash('sha256').update(password).digest('hex');
function audit(req,action,target) {
  db.prepare('INSERT INTO admin_audit(admin_id,action,target) VALUES(?,?,?)').run(req.admin.id,action,String(target));
}
function audited(req,action,target,fn) {
  return db.transaction(()=> { const result=fn(); if(result.changes) audit(req,action,target); return result; })();
}
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
  const claim = verifyToken(token);
  if (!claim || !Number.isInteger(claim.sub) || typeof claim.sid !== 'string') return res.status(401).json({error:'Authentication required.'});
  const user = db.prepare('SELECT id, username, password FROM admin_users WHERE id = ?').get(claim.sub);
  const session = db.prepare('SELECT id FROM admin_sessions WHERE id = ? AND admin_id = ? AND expires_at > ?').get(claim.sid, claim.sub, Date.now());
  if (!user || !session || claim.version !== versionOf(user.password)) return res.status(401).json({error:'Session expired. Sign in again.'});
  req.admin = {id:user.id,username:user.username,sid:claim.sid};
  res.setHeader('Cache-Control','no-store'); next();
}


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

app.use(compression()); // gzip text files: the JS bundle drops from ~280 KB to ~90 KB on the wire
app.use(helmet({referrerPolicy:{policy:'strict-origin-when-cross-origin'}}));
app.use((req,res,next)=>{
  const started=Date.now(), id=crypto.randomUUID();res.setHeader('X-Request-ID',id);
  res.on('finish',()=>{if(res.statusCode>=500 || (process.env.REQUEST_LOG==='1' && req.path!=='/api/health'))console.log(JSON.stringify({event:'http',id,method:req.method,route:req.route?.path?.toString()||'unmatched',status:res.statusCode,ms:Date.now()-started}));});
  if(req.path.startsWith('/api/'))res.setHeader('Cache-Control','no-store');
  next();
});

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
const PHONE_RE = /^(?=(?:\D*\d){7,15}\D*$)[0-9+\-\s()]{7,20}$/;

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
  express.static(uploadDir, { dotfiles: 'deny', index: false, maxAge:'1d' })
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
  try { db.prepare('SELECT 1').get(); fs.accessSync(uploadDir,fs.constants.R_OK|fs.constants.W_OK); res.json({status:'ok'}); } catch { res.status(503).json({status:'unavailable'}); }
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

    const sid = crypto.randomUUID();
    db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(Date.now());
    db.prepare('INSERT INTO admin_sessions (id, admin_id, expires_at) VALUES (?, ?, ?)').run(sid,user.id,Date.now()+8*60*60*1000);
    res.json({
      success: true,
      user: { username: user.username, name: user.name, role: user.role },
      token: signToken({ sub: user.id, username: user.username, sid, version: versionOf(user.password) })
    });
  } catch (error) {
    console.error(JSON.stringify({event:'login_error',code:error.code||'internal'}));
    res.status(500).json({ error: 'Internal server error during authentication.' });
  }
});

app.post('/api/admin/logout', requireAdmin, (req,res)=>{db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(req.admin.sid); res.json({success:true});});

app.post('/api/admin/change-password', requireAdmin, loginLimiter, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || currentPassword.length > 200 || typeof newPassword !== 'string') {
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

    audited(req,'password.change',user.id,()=>db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashPassword(newPassword), user.id));
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error(JSON.stringify({event:'change_password_error',code:error.code||'internal'}));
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

      audit(req,'media.upload',req.file.filename);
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
      console.error(JSON.stringify({event:'upload_error',code:error.code||'internal'}));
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
    console.error(JSON.stringify({event:'error_fetching_media',code:error.code||'internal'}));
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
    if (filename !== req.params.filename || !fs.statSync(filePath).isFile()) return res.status(404).end();
    const ref = `/uploads/${filename}`, quoted = `"${ref}"`;
    if (db.prepare('SELECT id FROM products WHERE image = ? OR instr(COALESCE(images, \'\'), ?) > 0').get(ref, quoted)) return res.status(409).json({error:'Media is assigned to a product.'});
    if (db.prepare('SELECT id FROM projects WHERE instr(images, ?) > 0').get(quoted)) return res.status(409).json({error:'Media is used by a Past Project.'});
    if (db.prepare("SELECT 1 FROM settings WHERE key = 'hero_image' AND value = ?").get(ref)) return res.status(409).json({error:'Media is the home page photo.'});
    fs.unlinkSync(filePath);
    audit(req,'media.delete',filename);
    res.json({ success: true, message: `File ${filename} deleted successfully.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_deleting_media',code:error.code||'internal'}));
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
    const rawPath = cleanStr(req.body?.path, 200);
    const visitPath = rawPath===null?null:rawPath.split(/[?#]/)[0];
    if (!ua || BOT_RE.test(ua) || visitPath === null || !(visitPath==='/' || /^\/products\/[a-zA-Z0-9_-]+$/.test(visitPath))) {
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
    console.error(JSON.stringify({event:'visit_log_error',code:error.code||'internal'}));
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
    console.error(JSON.stringify({event:'error_fetching_visits',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to retrieve visitor statistics' });
  }
});

/* ------------------------------------------------------------------ */
/* Dashboard stats (admin only)                                        */
/* ------------------------------------------------------------------ */

app.get('/api/stats', requireAdmin, (req, res) => {
  try {
    const totalOrdersRow = db.prepare("SELECT COUNT(*) as count, SUM(CASE WHEN status != 'Cancelled' THEN total_amount ELSE 0 END) as totalRevenue FROM orders").get();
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
    console.error(JSON.stringify({event:'error_fetching_stats',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to retrieve stats' });
  }
});

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

// Up to 3 photos per product; older products without a list fall back to their single image.
function productImages(r) {
  const list = safeJsonParse(r.images, []);
  const clean = Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  return clean.length ? clean : (r.image ? [r.image] : []);
}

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
      images: productImages(r)
    }));
    res.json(products);
  } catch (error) {
    console.error(JSON.stringify({event:'error_fetching_products',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

app.get('/api/admin/operations',requireAdmin,(req,res)=>res.json({notifications:queueCounts(),migrations:db.prepare('SELECT version FROM schema_migrations ORDER BY version').all().map(r=>r.version),persistentPathConfigured:Boolean(process.env.DATA_DIR)}));
app.get('/api/admin/orders/:id/history',requireAdmin,(req,res)=>res.json(db.prepare('SELECT status,admin_id,created_at FROM order_status_history WHERE order_id=? ORDER BY id').all(req.params.id)));
app.post('/api/admin/notifications/:id/retry',requireAdmin,(req,res)=>{const result=audited(req,'notification.retry',req.params.id,()=>db.prepare("UPDATE notification_jobs SET state='pending',attempts=0,next_at=?,finished_at=NULL WHERE id=? AND state='failed'").run(Date.now(),req.params.id));res.status(result.changes?200:404).json({success:Boolean(result.changes)});});
app.get('/api/admin/notifications',requireAdmin,(req,res)=>res.json(db.prepare('SELECT id,kind,reference,channel,state,attempts,next_at FROM notification_jobs WHERE state!=\'sent\' ORDER BY id DESC LIMIT 200').all()));
app.get('/api/admin/audit', requireAdmin, (req,res)=>{res.json(db.prepare('SELECT id,admin_id,action,target,created_at FROM admin_audit ORDER BY id DESC LIMIT 200').all());});
app.get('/api/admin/products', requireAdmin, (req,res)=> {
  const rows = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
  res.json(rows.map(r=>({...r,isQuoteBased:Boolean(r.is_quote_based),priceFormatted:r.price_formatted,materialGauge:r.material_gauge,fallbackIcon:r.fallback_icon,shortDescription:r.short_description,fullDescription:r.full_description,specifications:safeJsonParse(r.specifications,[]),images:productImages(r)})));
});

// Images must be one of our own files, never an arbitrary external URL.
const IMAGE_PATH_RE = /^\/(uploads|images\/products)\/[A-Za-z0-9._-]{1,200}$/;
function imageExists(value) {
  if (typeof value !== 'string' || !IMAGE_PATH_RE.test(value)) return false;
  const base = path.basename(value);
  if (base.startsWith('.') || !ALLOWED_EXTS.includes(path.extname(base).toLowerCase())) return false;
  const file = path.join(value.startsWith('/uploads/') ? uploadDir : path.resolve(__dirname,'../public/images/products'),base);
  try { return fs.statSync(file).isFile(); } catch { return false; }
}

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
    if (image !== undefined && !imageExists(image)) {
      return res.status(400).json({ error: 'Image must be a file in /uploads or /images/products.' });
    }
    let imagesJson;
    let firstImage = image;
    if (images !== undefined) {
      if (!Array.isArray(images) || images.length > 3 || !images.every(imageExists)) {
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

    const result = audited(req,'product.update',id,()=>db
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
      .run(price, pf, nm, mg, firstImage, imagesJson, is_active, id));

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ success: true, message: `Product ${id} updated in database.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_updating_product',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Admin: add a new product to the catalogue (name, price and up to 3 photos are the essentials).
const PRODUCT_CATEGORIES = {
  'Gates & Security Doors': 'ShieldAlert',
  'Windows & Burglar Proofing': 'Grid',
  'Metallic Furniture (Chairs, Dining Tables & Desks)': 'Armchair',
  'Structural & Commercial (Roof Trusses, Car Shades & Containers)': 'Triangle'
};
function productSlug(name) {
  const base = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'product';
  let id = base;
  for (let n = 2; db.prepare('SELECT 1 FROM products WHERE id = ?').get(id); n++) id = `${base}-${n}`;
  return id;
}

app.post('/api/products', requireAdmin, (req, res) => {
  try {
    const { name, price, category, shortDescription, images } = req.body || {};
    const nm = cleanStr(name, 200, { required: true });
    const desc = cleanStr(shortDescription, 400);
    if (nm === null || desc === null) {
      return res.status(400).json({ error: 'Please give the product a name (up to 200 characters).' });
    }
    if (!Number.isInteger(price) || price < 1 || price > 1_000_000_000) {
      return res.status(400).json({ error: 'Price must be a whole number of UGX between 1 and 1,000,000,000.' });
    }
    if (!Object.hasOwn(PRODUCT_CATEGORIES, category)) {
      return res.status(400).json({ error: 'Choose one of the shop categories.' });
    }
    const photos = images === undefined ? [] : images;
    if (!Array.isArray(photos) || photos.length > 3 || !photos.every(imageExists)) {
      return res.status(400).json({ error: 'Send up to 3 photos, each a file in /uploads or /images/products.' });
    }
    const id = productSlug(nm);
    const summary = desc || `${nm}, fabricated to order in our Kibuye workshop.`;
    const created = audited(req, 'product.create', id, () => db.prepare(`
      INSERT INTO products (
        id, name, category, price, price_formatted, image, images, fallback_icon,
        is_quote_based, badge, material_gauge, dimensions, finish,
        short_description, full_description, specifications, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, ?, ?, '[]', 1)
    `).run(
      id, nm, category, price, `UGX ${price.toLocaleString('en-US')}`, photos[0] || null, JSON.stringify(photos),
      PRODUCT_CATEGORIES[category], 'Heavy-gauge mild steel', 'Made to your site measurements',
      'Anti-rust red oxide primer + topcoat', summary, summary
    ));
    if (!created.changes) return res.status(500).json({ error: 'Product could not be saved.' });
    res.status(201).json({ success: true, id });
  } catch (error) {
    console.error(JSON.stringify({event:'error_creating_product',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.patch('/api/products/:id/media', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { image } = req.body || {};

    if (!imageExists(image)) {
      return res.status(400).json({ error: 'Image must be a file in /uploads or /images/products.' });
    }

    const result = audited(req,'product.media',id,()=>db.prepare('UPDATE products SET image = ?, images = ? WHERE id = ?').run(image, JSON.stringify([image]), id));
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ success: true, message: `Product ${id} media updated.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_updating_product_media',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to update product media in database.' });
  }
});

/* ------------------------------------------------------------------ */
/* Home photo and Past Projects (managed in the admin)                 */
/* ------------------------------------------------------------------ */

const UPLOAD_PATH_RE = /^\/uploads\/[A-Za-z0-9._-]{1,200}$/;
const isImageFile = (p) => /\.(jpe?g|png|webp|gif)$/i.test(p);

// Home page photo: one picture behind the main headline (chosen in the admin).
app.get('/api/hero', (req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'hero_image'").get();
  res.json({ image: row && row.value ? row.value : null });
});

app.put('/api/hero', requireAdmin, (req, res) => {
  const image = req.body?.image;
  if (image !== null && !(imageExists(image) && UPLOAD_PATH_RE.test(image) && isImageFile(image))) {
    return res.status(400).json({ error: 'Send one picture (jpg, png, webp or gif) uploaded through the admin, or null to remove it.' });
  }
  audited(req, 'hero.update', image || 'removed', () =>
    db.prepare("INSERT INTO settings (key, value) VALUES ('hero_image', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(image));
  res.json({ success: true, image });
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
  if (!Array.isArray(images) || images.length !== 1 ||
      !images.every((x) => typeof x === 'string' && UPLOAD_PATH_RE.test(x) && isImageFile(x) && imageExists(x))) {
    return { error: 'Add exactly one picture (jpg, png, webp or gif) uploaded through the admin.' };
  }
  return { value: { title, location, description, completed, images: JSON.stringify(images) } };
}

app.post('/api/projects', requireAdmin, (req, res) => {
  const v = validateProject(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const id = newId('PRJ');
  audited(req, 'project.create', id, () =>
    db.prepare('INSERT INTO projects (id, title, location, description, completed, images) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, v.value.title, v.value.location, v.value.description, v.value.completed, v.value.images));
  res.status(201).json(projectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(id)));
});

app.put('/api/projects/:id', requireAdmin, (req, res) => {
  const v = validateProject(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const r = audited(req, 'project.update', req.params.id, () =>
    db.prepare('UPDATE projects SET title = ?, location = ?, description = ?, completed = ?, images = ? WHERE id = ?')
      .run(v.value.title, v.value.location, v.value.description, v.value.completed, v.value.images, req.params.id));
  if (r.changes === 0) return res.status(404).json({ error: 'Project not found.' });
  res.json(projectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)));
});

app.delete('/api/projects/:id', requireAdmin, (req, res) => {
  const r = audited(req, 'project.delete', req.params.id, () =>
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id));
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
    console.error(JSON.stringify({event:'error_fetching_orders',code:error.code||'internal'}));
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
    if (fulfillment_type === 'delivery' && !delivery_address) return res.status(400).json({error:'Delivery address is required.'});
    if (!PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json({ error: 'Invalid payment method.' });
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return res.status(400).json({ error: 'Your cart must contain between 1 and 50 items.' });
    }

    const key = body.request_id;
    if (typeof key !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) return res.status(400).json({error:'A valid order request ID is required. Refresh the website.'});
    const fingerprint = crypto.createHash('sha256').update(JSON.stringify({customer_name,customer_phone,delivery_address,notes,fulfillment_type,payment_method,items:body.items.map(i=>({id:i?.id,quantity:i?.quantity}))})).digest('hex');
    if(db.prepare('SELECT 1 FROM deleted_order_requests WHERE request_id=?').get(key)) return res.status(410).json({error:'This order reference was removed. Contact the workshop before submitting again.'});
    const prior = db.prepare('SELECT id, subtotal, delivery_fee, total_amount, items, request_hash FROM orders WHERE request_id = ?').get(key);
    if (prior) {
      if (prior.request_hash !== fingerprint) return res.status(409).json({error:'Request ID was used with different order details.'});
      return res.json({success:true,orderId:prior.id,subtotal:prior.subtotal,deliveryFee:prior.delivery_fee,total:prior.total_amount,items:safeJsonParse(prior.items,[])});
    }
    if (new Set(body.items.map(i=>i?.id)).size !== body.items.length) return res.status(400).json({error:'Duplicate product lines.'});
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
        total_amount, status, notes, items, created_at, request_id, request_hash
      ) VALUES (
        @id, @customer_name, @customer_phone, @delivery_address,
        @fulfillment_type, @payment_method, @subtotal, @delivery_fee,
        @total_amount, 'Pending', @notes, @items, datetime('now'), @request_id, @request_hash
      )
    `);

    let id;
    for (let attempt = 0; attempt < 5; attempt++) {
      id = newId('LMW');
      try {
        db.transaction(()=>{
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
          items: JSON.stringify(lines), request_id:key, request_hash:fingerprint
        });
          notify('order',id);
        })();
        return res.status(201).json({
          success: true,
          orderId: id,
          subtotal,
          deliveryFee: delivery_fee,
          total: total_amount, items:lines,
          message: 'Order saved successfully.'
        });
      } catch (e) {
        if (!String(e.message).includes('UNIQUE')) throw e; // only retry on an ID collision
      }
    }
    throw new Error('Could not generate a unique order ID');
  } catch (error) {
    console.error(JSON.stringify({event:'error_creating_order',code:error.code||'internal'}));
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

    const result = audited(req,'order.status',id,()=>{const previous=db.prepare('SELECT status FROM orders WHERE id=?').get(id);const result=db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status,id);if(result.changes && previous.status!==status)db.prepare('INSERT INTO order_status_history(order_id,status,admin_id) VALUES(?,?,?)').run(id,status,req.admin.id);return result;});
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, message: `Order ${id} status updated to ${status}.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_updating_order_status',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

app.delete('/api/orders/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const result = audited(req,'order.delete',id,()=>db.prepare('DELETE FROM orders WHERE id = ?').run(id));
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, message: `Order ${id} deleted.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_deleting_order',code:error.code||'internal'}));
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
    console.error(JSON.stringify({event:'error_fetching_quotes',code:error.code||'internal'}));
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
        db.transaction(()=>{insert.run({ id, ...fields }); notify('quote',id);})();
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
    console.error(JSON.stringify({event:'error_creating_quote',code:error.code||'internal'}));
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

    const result = audited(req,'quote.status',id,()=>db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, id));
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json({ success: true, message: `Quote ${id} updated to ${status}.` });
  } catch (error) {
    console.error(JSON.stringify({event:'error_updating_quote_status',code:error.code||'internal'}));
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
    console.error(JSON.stringify({event:'error_fetching_messages',code:error.code||'internal'}));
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

    const info = db.transaction(()=>{
    const info = db
      .prepare(`
        INSERT INTO messages (name, phone, service, message, status, created_at)
        VALUES (?, ?, ?, ?, 'Unread', datetime('now'))
      `)
      .run(name, phone, service, message);

      notify('enquiry',Number(info.lastInsertRowid)); return info;
    })();
    res.status(201).json({
      success: true,
      messageId: Number(info.lastInsertRowid),
      message: 'Message stored in database.'
    });
  } catch (error) {
    console.error(JSON.stringify({event:'error_saving_message',code:error.code||'internal'}));
    res.status(500).json({ error: 'Failed to save message' });
  }
});

/* ------------------------------------------------------------------ */
/* Error handling                                                      */
/* ------------------------------------------------------------------ */

app.get('/api/public-product/:id',(req,res)=>{const row=publicProduct(req.params.id);if(!row)return res.status(404).json({error:'Product not found.'});res.json(row);});
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

/* ------------------------------------------------------------------ */
/* Production: serve the built website (run `npm run build` first)     */
/* ------------------------------------------------------------------ */

const distDir = path.resolve(__dirname, '../dist');
app.get('/robots.txt',(req,res)=>res.type('text/plain').send(robots()));
app.get('/sitemap.xml',(req,res)=>siteOrigin()?res.type('application/xml').send(sitemap()):res.status(503).type('text/plain').send('PUBLIC_SITE_URL is not configured.'));
// Missing uploads must never return the SPA or a stale copy in dist.
app.use('/uploads',(req,res)=>res.status(404).end());
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  const template=fs.readFileSync(path.join(distDir,'index.html'),'utf8');
  app.use('/assets',express.static(path.join(distDir,'assets'),{immutable:true,maxAge:'1y',fallthrough:false}));
  app.use(express.static(distDir,{index:false,maxAge:'1h'}));
  app.get('*',(req,res)=>{
    if (/\.[a-z0-9]{1,8}$/i.test(req.path)) return res.status(404).end();
    const page=publicPage(template,req.path);
    res.setHeader('Cache-Control','no-cache');
    if(page.status!==200 || page.private)res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.status(page.status).type('html').send(page.html);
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
  if(err.status===404)return res.status(404).end();
  console.error(JSON.stringify({event:'unhandled_error',code:err.code||'internal'}));
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, HOST, () => {
  console.log(`Lutwama Metal Works Backend API running at http://localhost:${PORT}`);
  console.log(`Order alerts: ${describeChannels()}`);
  if ((process.env.RENDER||process.env.NODE_ENV==='production') && !process.env.DATA_DIR) console.warn('Production persistence not configured: confirm DATA_DIR before deployment.');
  startNotifications();
});
