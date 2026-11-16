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
import { hashPassword, verifyPassword, signToken, requireAdmin } from './auth.js';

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
      specifications: r.specifications ? safeJsonParse(r.specifications, []) : []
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
    const { price, priceFormatted, name, materialGauge, image, is_active } = req.body || {};

    if (price !== undefined && (!Number.isInteger(price) || price < 0 || price > 1_000_000_000)) {
      return res.status(400).json({ error: 'Price must be a whole number of UGX (0 to 1,000,000,000).' });
    }
    if (is_active !== undefined && ![0, 1].includes(is_active)) {
      return res.status(400).json({ error: 'is_active must be 0 or 1.' });
    }
    if (image !== undefined && !(typeof image === 'string' && IMAGE_PATH_RE.test(image))) {
      return res.status(400).json({ error: 'Image must be a file in /uploads or /images/products.' });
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
          is_active = COALESCE(?, is_active)
        WHERE id = ?
      `)
      .run(price, pf, nm, mg, image, is_active, id);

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

    const result = db.prepare('UPDATE products SET image = ? WHERE id = ?').run(image, id);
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
});
