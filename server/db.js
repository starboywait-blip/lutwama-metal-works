import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { hashPassword, isHashed } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// On a host with a persistent disk, set DATA_DIR to its mount path (e.g. /var/data).
// The database lives in DATA_DIR/database and uploads in DATA_DIR/uploads.
const dbDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR, 'database')
  : path.resolve(__dirname, './database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'lutwama.db');
const db = new DatabaseSync(dbPath);

// Sanitize undefined -> null for SQLite parameter binding
const sanitize = (val) => {
  if (val === undefined) return null;
  if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Uint8Array)) {
    const copy = {};
    for (const [k, v] of Object.entries(val)) {
      copy[k] = v === undefined ? null : v;
    }
    return copy;
  }
  return val;
};

const origPrepare = db.prepare.bind(db);
db.prepare = (sql) => {
  const stmt = origPrepare(sql);
  const origRun = stmt.run.bind(stmt);
  const origGet = stmt.get.bind(stmt);
  const origAll = stmt.all.bind(stmt);
  stmt.run = (...args) => origRun(...args.map(sanitize));
  stmt.get = (...args) => origGet(...args.map(sanitize));
  stmt.all = (...args) => origAll(...args.map(sanitize));
  return stmt;
};

// Transaction wrapper
db.transaction = (fn) => (...args) => {
  db.exec('BEGIN');
  try {
    const res = fn(...args);
    db.exec('COMMIT');
    return res;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
};

// Pragma helper
db.pragma = (str) => {
  try {
    return db.exec(`PRAGMA ${str};`);
  } catch (e) {
    console.warn('Pragma warning:', e.message);
  }
};

// Enable WAL mode for high performance
db.pragma('journal_mode = WAL');
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'Workshop Manager',
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    price_formatted TEXT,
    image TEXT,
    fallback_icon TEXT,
    is_quote_based INTEGER DEFAULT 0,
    badge TEXT,
    material_gauge TEXT,
    dimensions TEXT,
    finish TEXT,
    short_description TEXT,
    full_description TEXT,
    specifications TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT,
    fulfillment_type TEXT DEFAULT 'pickup',
    payment_method TEXT DEFAULT 'MTN Mobile Money',
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER DEFAULT 0,
    total_amount INTEGER NOT NULL,
    status TEXT DEFAULT 'Pending',
    notes TEXT,
    items TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    customer_name TEXT,
    customer_phone TEXT,
    project_type TEXT NOT NULL,
    metal_type TEXT,
    dimensions TEXT,
    finish TEXT,
    location TEXT,
    notes TEXT,
    estimated_price TEXT,
    status TEXT DEFAULT 'New',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    service TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'Unread',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day TEXT NOT NULL,
    visitor TEXT NOT NULL,
    path TEXT,
    device TEXT,
    referrer TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_visits_day ON visits(day);
`);

// Additive schema migrations for existing installations.
db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT DEFAULT CURRENT_TIMESTAMP)');
if (!db.prepare('SELECT version FROM schema_migrations WHERE version = 1').get()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const cols = new Set(db.prepare('PRAGMA table_info(orders)').all().map(c=>c.name));
    if (!cols.has('request_id')) db.exec('ALTER TABLE orders ADD COLUMN request_id TEXT');
    if (!cols.has('request_hash')) db.exec('ALTER TABLE orders ADD COLUMN request_hash TEXT');
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_request ON orders(request_id); CREATE TABLE IF NOT EXISTS admin_sessions (id TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admin_users(id), expires_at INTEGER NOT NULL); INSERT INTO schema_migrations(version) VALUES (1)');
    db.exec('COMMIT');
  } catch(e) { db.exec('ROLLBACK'); throw e; }
}
if (!db.prepare('SELECT version FROM schema_migrations WHERE version = 2').get()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS admin_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_admin_audit_time ON admin_audit(created_at); INSERT INTO schema_migrations(version) VALUES (2);`);
    db.exec('COMMIT');
  } catch(e) { db.exec('ROLLBACK'); throw e; }
}
// Stage 2: durable outbox, idempotency tombstones and order status history.
if (!db.prepare('SELECT version FROM schema_migrations WHERE version = 3').get()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`
      CREATE TABLE notification_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, job_key TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
        kind TEXT NOT NULL, reference TEXT NOT NULL, channel TEXT NOT NULL CHECK(channel IN ('email','telegram')),
        state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','failed')),
        attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, finished_at INTEGER,
        UNIQUE(kind,reference,channel)
      );
      CREATE INDEX idx_notification_due ON notification_jobs(channel,state,next_at);
      CREATE TABLE deleted_order_requests (request_id TEXT PRIMARY KEY, request_hash TEXT NOT NULL);
      CREATE TRIGGER preserve_order_request BEFORE DELETE ON orders WHEN OLD.request_id IS NOT NULL AND OLD.request_hash IS NOT NULL
        BEGIN INSERT OR IGNORE INTO deleted_order_requests VALUES(OLD.request_id,OLD.request_hash); END;
      CREATE TABLE order_status_history (id INTEGER PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, status TEXT NOT NULL, admin_id INTEGER REFERENCES admin_users(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
      CREATE INDEX idx_order_history ON order_status_history(order_id,id);
      INSERT INTO order_status_history(order_id,status) SELECT id,status FROM orders;
      CREATE TRIGGER new_order_history AFTER INSERT ON orders BEGIN INSERT INTO order_status_history(order_id,status) VALUES(NEW.id,NEW.status); END;
      INSERT INTO schema_migrations(version) VALUES(3);
    `);
    db.exec('COMMIT');
  } catch(e) {db.exec('ROLLBACK');throw e;}
}
// Version 4: home photo setting, admin-managed Past Projects, and up to 3 photos per product.
if (!db.prepare('SELECT version FROM schema_migrations WHERE version = 4').get()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, location TEXT, description TEXT, completed TEXT,
        images TEXT NOT NULL DEFAULT '[]', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    if (!db.prepare("SELECT 1 FROM pragma_table_info('products') WHERE name = 'images'").get()) {
      db.exec("ALTER TABLE products ADD COLUMN images TEXT DEFAULT '[]'");
    }
    db.exec('INSERT INTO schema_migrations(version) VALUES(4)');
    db.exec('COMMIT');
  } catch(e) {db.exec('ROLLBACK');throw e;}
}
// Version 5: product photos were shrunk to WebP; point existing rows at the new files.
if (!db.prepare('SELECT version FROM schema_migrations WHERE version = 5').get()) {
  const PHOTO_RENAMES = [
  ['/images/products/car-shade-1.png', '/images/products/car-shade-1.webp'],
  ['/images/products/chairs-1.png', '/images/products/chairs-1.webp'],
  ['/images/products/container-1.png', '/images/products/container-1.webp'],
  ['/images/products/desk-1.png', '/images/products/desk-1.webp'],
  ['/images/products/dining-table-1.png', '/images/products/dining-table-1.webp'],
  ['/images/products/door-1.png', '/images/products/door-1.webp'],
  ['/images/products/gate-1.jpeg', '/images/products/gate-1.webp'],
  ['/images/products/railing-1.png', '/images/products/railing-1.webp'],
  ['/images/products/tank-stand-1.png', '/images/products/tank-stand-1.webp'],
  ['/images/products/trusses-1.png', '/images/products/trusses-1.webp'],
  ['/images/products/window-1.png', '/images/products/window-1.webp']
  ];
  db.exec('BEGIN IMMEDIATE');
  try {
    const fixOne = db.prepare('UPDATE products SET image = ? WHERE image = ?');
    const fixAll = db.prepare("UPDATE products SET images = replace(images, ?, ?) WHERE images LIKE '%' || ? || '%'");
    for (const [from, to] of PHOTO_RENAMES) { fixOne.run(to, from); fixAll.run(from, to, from); }
    db.exec('INSERT INTO schema_migrations(version) VALUES(5)');
    db.exec('COMMIT');
  } catch(e) {db.exec('ROLLBACK');throw e;}
}
// ---- Admin account setup (passwords are always stored hashed) ----
const LEGACY_DEFAULT_PASSWORD = 'lutwama2026'; // old publicly-known default; never accepted
const randomPassword = () => crypto.randomBytes(12).toString('base64url');

// 1. Migrate any old plaintext passwords to hashes.
//    If an account still uses the old public default, replace it with a new random one.
for (const row of db.prepare('SELECT id, username, password FROM admin_users').all()) {
  if (isHashed(row.password)) continue;
  if (row.password === LEGACY_DEFAULT_PASSWORD) {
    const fresh = randomPassword();
    db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashPassword(fresh), row.id);
    console.log('==================================================================');
    console.log(`  The old default password for "${row.username}" was disabled.`);
    console.log(`  NEW one-time password: ${fresh}`);
    console.log('  Change it with: npm run set-password   (shown only once)');
    console.log('==================================================================');
  } else {
    db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashPassword(row.password), row.id);
    console.log(`Upgraded stored password for "${row.username}" to a secure hash.`);
  }
}

// 2. Create the first admin if none exists.
//    Use ADMIN_USERNAME / ADMIN_PASSWORD from the environment, or generate a random password.
const countAdmins = db.prepare('SELECT COUNT(*) as count FROM admin_users').get();
if (countAdmins.count === 0) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  let password = process.env.ADMIN_PASSWORD;
  const generated = !password;
  if (generated) password = randomPassword();
  if (password.length < 10) {
    throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
  }
  db.prepare(`
    INSERT INTO admin_users (username, password, name, role)
    VALUES (?, ?, ?, ?)
  `).run(username, hashPassword(password), 'Lutwama Workshop Manager', 'Master Fabricator & Admin');
  console.log('==================================================================');
  console.log(`  Admin account created. Username: ${username}`);
  if (generated) {
    console.log(`  One-time password: ${password}`);
    console.log('  Save it now and change it after logging in. It is not shown again.');
  } else {
    console.log('  Password taken from ADMIN_PASSWORD.');
  }
  console.log('==================================================================');
}

// Seed default products if empty
const countProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (countProducts.count === 0) {
  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, name, category, price, price_formatted, image, fallback_icon,
      is_quote_based, badge, material_gauge, dimensions, finish,
      short_description, full_description, specifications, is_active
    ) VALUES (
      @id, @name, @category, @price, @price_formatted, @image, @fallback_icon,
      @is_quote_based, @badge, @material_gauge, @dimensions, @finish,
      @short_description, @full_description, @specifications, 1
    )
  `);

  const initialProducts = [
    {
      id: "gate-double-leaf",
      name: "Double-Leaf Sliding Security Gate (Heavy Gauge Mild Steel)",
      category: "Gates & Security Doors",
      price: 2400000,
      price_formatted: "UGX 2,400,000",
      image: "/images/products/gate-1.webp",
      fallback_icon: "ShieldAlert",
      is_quote_based: 0,
      badge: "Best Seller",
      material_gauge: "14-Gauge (2.0mm) Cold-Rolled Mild Steel Tubing & Heavy-Duty Solid Plate",
      dimensions: "Standard: 4.2m width x 2.2m height (Custom site sizing available)",
      finish: "Anti-rust red oxide primer + Double automotive acrylic polyurethane topcoat (Matte or Gloss Black/Bronze)",
      short_description: "Heavy-duty sliding security gate engineered with industrial ball-bearing rollers, hardened lock housing, and anti-lift top guides.",
      full_description: "Manufactured right here in our Kibuye workshop using heavy 14-gauge structural square hollow sections (SHS). Engineered specifically for residential compounds, commercial perimeters, and industrial parks in Kampala and Wakiso.",
      specifications: JSON.stringify([
        { label: "Main Frame", value: "75mm x 50mm x 2.0mm RHS" },
        { label: "Wheel Assembly", value: "Dual 100mm V-Groove hardened steel bearings" },
        { label: "Locking System", value: "Recessed multi-point deadlock box" }
      ])
    },
    {
      id: "door-reinforced-security",
      name: "Reinforced Steel Front Security Door",
      category: "Gates & Security Doors",
      price: 950000,
      price_formatted: "UGX 950,000",
      image: "/images/products/door-1.webp",
      fallback_icon: "DoorClosed",
      is_quote_based: 0,
      badge: "High Security",
      material_gauge: "16-Gauge (1.5mm) Steel Frame with Reinforced Internal Ribs",
      dimensions: "900mm width x 2,100mm height (Single leaf standard frame)",
      finish: "Red Oxide Primer + Hammered Antique Bronze / Midnight Black Enamel",
      short_description: "Ultra-rigid security entrance door complete with 4-way anti-crowbar locking points and heavy steel subframe.",
      full_description: "Constructed with solid internal horizontal steel ribs, double-skin cold-pressed steel face, and anti-jemmy flange edges.",
      specifications: JSON.stringify([
        { label: "Core", value: "45mm reinforced composite core" },
        { label: "Hinges", value: "3x 120mm greasable ball-bearing butt hinges" }
      ])
    },
    {
      id: "window-burglar-grill",
      name: "Modern Geometric Window Burglar Proofing Grill",
      category: "Windows & Burglar Proofing",
      price: 280000,
      price_formatted: "UGX 280,000 (per unit)",
      image: "/images/products/window-1.webp",
      fallback_icon: "Grid",
      is_quote_based: 0,
      badge: "Architectural",
      material_gauge: "16mm Solid Square Bar & 25mm Flat Bar Frame",
      dimensions: "Standard 1,200mm x 1,500mm",
      finish: "Rust-Inhibitive Base Coat + Electrostatic Satin White / Charcoal Grey",
      short_description: "Contemporary geometric architectural burglar bars that maximize daylight and ventilation while offering uncompromising intrusion deterrence.",
      full_description: "Escape the dated look with our modern architectural geometric metal grills. Fully welded with seamless T-joints and ground smooth.",
      specifications: JSON.stringify([
        { label: "Stock", value: "16mm solid cold-drawn square steel bar" },
        { label: "Fastening", value: "Concealed 10mm masonry anchors" }
      ])
    },
    {
      id: "table-dining-6seater",
      name: "Metallic 6-Seater Dining Table (Steel Frame & Top Options)",
      category: "Metallic Furniture (Chairs, Dining Tables & Desks)",
      price: 850000,
      price_formatted: "UGX 850,000",
      image: "/images/products/dining-table-1.webp",
      fallback_icon: "Layers",
      is_quote_based: 0,
      badge: "Handcrafted",
      material_gauge: "50mm x 50mm x 2.0mm Industrial Box Section & Hardwood / Steel Top",
      dimensions: "1,800mm (L) x 900mm (W) x 760mm (H)",
      finish: "Matte Black Powder-Coat Look Enamel + Kiln-Dried Wood Top",
      short_description: "Sturdy industrial dining table blending heavy-duty welded steel trestle legs with kiln-dried local timber or steel top.",
      full_description: "Perfect for homes, restaurants, café patios, and executive conference spaces. Fitted with floor-protective leveling glides.",
      specifications: JSON.stringify([
        { label: "Legs", value: "50mm x 50mm welded trapezoid steel" },
        { label: "Load", value: "350+ kg static load tested" }
      ])
    },
    {
      id: "desk-office-study",
      name: "Heavy-Duty Office & Study Metallic Desk",
      category: "Metallic Furniture (Chairs, Dining Tables & Desks)",
      price: 450000,
      price_formatted: "UGX 450,000",
      image: "/images/products/desk-1.webp",
      fallback_icon: "Laptop",
      is_quote_based: 0,
      badge: "Ergonomic & Rugged",
      material_gauge: "38mm x 38mm x 1.6mm Square Hollow Section",
      dimensions: "1,200mm (L) x 600mm (W) x 750mm (H)",
      finish: "Industrial Blue & Matte Black Powder Finish with Scratch-Resistant Top",
      short_description: "Indestructible study and workstation desk with integrated steel cable grommet, book rack shelf, and reinforced crossbar.",
      full_description: "Built to withstand decades of rigorous daily use in schools, universities, remote home offices, and commercial workspaces.",
      specifications: JSON.stringify([
        { label: "Chassis", value: "Full perimeter steel subframe" },
        { label: "Storage", value: "Perforated steel book/CPU tray" }
      ])
    },
    {
      id: "chairs-dining-cafe",
      name: "Modern Metallic Dining / Café Chairs (Set of 4)",
      category: "Metallic Furniture (Chairs, Dining Tables & Desks)",
      price: 520000,
      price_formatted: "UGX 520,000 (Set of 4)",
      image: "/images/products/chairs-1.webp",
      fallback_icon: "Armchair",
      is_quote_based: 0,
      badge: "Stackable Pack",
      material_gauge: "22mm Round Steel Pipe (1.5mm wall thickness) & Bent Steel",
      dimensions: "440mm (W) x 480mm (D) x 840mm (H)",
      finish: "Vibrant Royal Blue / Industrial Matte Black",
      short_description: "Ultra-durable, stackable commercial-grade metal chairs engineered for cafes, conference halls, and verandas.",
      full_description: "A set of 4 precision-bent metallic chairs designed for indoor and outdoor hospitality environments in Uganda.",
      specifications: JSON.stringify([
        { label: "Quantity", value: "Set of 4 stackable chairs" },
        { label: "Tubing", value: "CNC mandrel-bent 22mm steel" }
      ])
    },
    {
      id: "railing-staircase-balcony",
      name: "Wrought Iron & Mild Steel Staircase Railing",
      category: "Gates & Security Doors",
      price: 350000,
      price_formatted: "UGX 350,000 (per meter)",
      image: "/images/products/railing-1.webp",
      fallback_icon: "Milestone",
      is_quote_based: 0,
      badge: "Custom Crafted",
      material_gauge: "Solid 14mm Twisted Wrought Iron Spindles with Steel Handrail",
      dimensions: "Fabricated to staircase rake / balcony length",
      finish: "Double Red Oxide Dip + Antique Gold Highlights or Midnight Black",
      short_description: "Elegant custom-forged staircase railings and balcony balustrades with decorative scrollwork.",
      full_description: "Enhance your duplex, hotel, or commercial building with custom-bent wrought iron railings fabricated along Kibuye–Entebbe Road.",
      specifications: JSON.stringify([
        { label: "Handrail", value: "50mm molded steel profile" },
        { label: "Spacing", value: "Maximum 100mm gap for child safety" }
      ])
    },
    {
      id: "trusses-steel-roof",
      name: "Custom Steel Roof Trusses (Design, Fabrication & Erection)",
      category: "Structural & Commercial (Roof Trusses, Car Shades & Containers)",
      price: 3500000,
      price_formatted: "From UGX 3,500,000",
      image: "/images/products/trusses-1.webp",
      fallback_icon: "Triangle",
      is_quote_based: 1,
      badge: "Structural Engineering",
      material_gauge: "Heavy-Gauge Angle Iron (50x50x4mm to 75x75x6mm)",
      dimensions: "Engineered spans from 6 meters up to 30+ meters clear span",
      finish: "Industrial Grade Red Oxide Primer + Zinc Chromate Anti-Corrosion Spray",
      short_description: "Engineered structural steel roof trusses for warehouses, churches, schools, and factories.",
      full_description: "Replace termite-prone timber with high-tensile structural steel roof trusses. We handle structural calculation, fabrication, transport, and crane erection.",
      specifications: JSON.stringify([
        { label: "Code", value: "AWS D1.1 Certified Structural Welding" },
        { label: "Purlins", value: "Heavy cleats welded at 900mm centers" }
      ])
    },
    {
      id: "car-shade-2car",
      name: "2-Car Heavy-Duty Steel Car Shade / Canopy",
      category: "Structural & Commercial (Roof Trusses, Car Shades & Containers)",
      price: 2800000,
      price_formatted: "UGX 2,800,000",
      image: "/images/products/car-shade-1.webp",
      fallback_icon: "Car",
      is_quote_based: 0,
      badge: "UV & Storm Proof",
      material_gauge: "100mm x 100mm x 3.0mm Structural Steel Posts & Curved Arch Rafters",
      dimensions: "5.5m width x 5.0m depth x 2.4m clearance height",
      finish: "Red Oxide Base + Gloss White/Blue Industrial Enamel with 95% UV Shade Net",
      short_description: "Cantilevered or 4-post steel parking canopy protecting vehicles from downpours and UV rays.",
      full_description: "Engineered to withstand heavy gusts and tropical storms in Uganda. Ground posts anchored into 600mm deep concrete foundations.",
      specifications: JSON.stringify([
        { label: "Posts", value: "100x100x3.0mm SHS Steel Columns" },
        { label: "Netting", value: "High-density 340 GSM UV-stabilized cloth" }
      ])
    },
    {
      id: "container-commercial-stall",
      name: "Modified Commercial Container Stall / Office Fabrication (20ft / 40ft)",
      category: "Structural & Commercial (Roof Trusses, Car Shades & Containers)",
      price: 6500000,
      price_formatted: "From UGX 6,500,000",
      image: "/images/products/container-1.webp",
      fallback_icon: "Container",
      is_quote_based: 1,
      badge: "Turnkey Modular",
      material_gauge: "Corten Steel ISO Shipping Container + Heavy Reinforcement Framing",
      dimensions: "20ft (6.0m x 2.4m x 2.6m) or 40ft (12.0m x 2.4m x 2.9m)",
      finish: "Marine-Grade Anti-Rust Treatment + Custom Branding Exterior",
      short_description: "Turnkey custom container fabrication for retail shops, pop-up restaurants, site offices, and pharmacy stalls.",
      full_description: "Transformed at our Kibuye workshop: precision hydraulic door cutting, structural frame reinforcement, roller shutter installation, and secure lockboxes.",
      specifications: JSON.stringify([
        { label: "Structure", value: "Wind & water tight genuine ISO container" },
        { label: "Security", value: "Anti-theft heavy lockbox enclosure" }
      ])
    },
    {
      id: "tank-stand-elevated",
      name: "Elevated Water Tank Steel Stand (2,000L–5,000L capacity)",
      category: "Structural & Commercial (Roof Trusses, Car Shades & Containers)",
      price: 1200000,
      price_formatted: "UGX 1,200,000",
      image: "/images/products/tank-stand-1.webp",
      fallback_icon: "Cylinder",
      is_quote_based: 0,
      badge: "High Load Certified",
      material_gauge: "75mm x 75mm x 6mm Heavy Angle Iron Legs & Cross-Braces",
      dimensions: "Base Platform 1.8m x 1.8m | Standard Heights: 3m, 4.5m, 6m",
      finish: "Hot Red Oxide Anti-Corrosion Bath + High-Gloss Protective Enamel",
      short_description: "Certified high-load structural steel tower engineered to safely elevate 2,000L to 5,000L water storage reservoirs.",
      full_description: "Fabricated with double-diagonal cross bracing and gusset plate welded joints. Crucial for gravity water pressure in residential compounds and farms.",
      specifications: JSON.stringify([
        { label: "Columns", value: "4x 75x75x6mm Equal Angle Iron" },
        { label: "Rating", value: "Rated for 6,000 kg total live water mass" }
      ])
    }
  ];

  const insertMany = db.transaction((products) => {
    for (const p of products) {
      insertProduct.run(p);
    }
  });

  insertMany(initialProducts);
  console.log('Seeded default products into SQLite database.');
}

export default db;
