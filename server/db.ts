import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'shopsphere.db');
export const db = new DatabaseSync(DB_PATH);

export const FREE_DELIVERY_THRESHOLD_CENTS = 10000; // $100.00
export const STANDARD_DELIVERY_FEE_CENTS = 799; // $7.99

export function centsToDollars(cents: number): number {
  return Math.round(cents) / 100;
}

export function initializeDatabase(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents > 0),
      original_price_cents INTEGER NOT NULL CHECK (original_price_cents >= price_cents),
      image_url TEXT,
      visual_key TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      rating REAL NOT NULL DEFAULT 4.5 CHECK (rating >= 0 AND rating <= 5),
      review_count INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      trending INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      remember INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE,
      guest_token TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (cart_id, product_id),
      FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
      delivery_charge_cents INTEGER NOT NULL CHECK (delivery_charge_cents >= 0),
      total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents >= 0),
      payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
      order_status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_image TEXT,
      product_visual_key TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents > 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents > 0),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
  `);

  seedCatalogIfEmpty();
}

function seedCatalogIfEmpty(): void {
  const existing = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
  if (existing.count > 0) return;

  const insertCategory = db.prepare(
    'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)'
  );

  const categories = [
    {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Quiet audio hardware, ambient desk tools, and portable everyday technology.',
      image_url: '/src/assets/images/product_headphones_slate_1797691962345.jpg',
    },
    {
      name: 'Fashion',
      slug: 'fashion',
      description: 'Tailored wool outerwear, fine merino knitwear, and enduring wardrobe staples.',
      image_url: '/src/assets/images/product_overcoat_camel_1797691962524.jpg',
    },
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Architectural lighting, stoneware vessels, and calm tactile pieces for modern spaces.',
      image_url: '/src/assets/images/product_lamp_ceramic_1797691962654.jpg',
    },
    {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Minimalist timepieces, full-grain leather goods, and thoughtfully sized travel carry.',
      image_url: '/src/assets/images/product_watch_cognac_1797691963153.jpg',
    },
  ];

  const catMap = new Map<string, number>();
  for (const cat of categories) {
    const result = insertCategory.run(cat.name, cat.slug, cat.description, cat.image_url);
    catMap.set(cat.slug, Number(result.lastInsertRowid));
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (
      name, slug, description, price_cents, original_price_cents,
      image_url, visual_key, category_id, stock, rating, review_count, featured, trending
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    {
      name: 'Aurelia Quiet ANC Headphones',
      slug: 'aurelia-quiet-anc-headphones',
      description:
        'Over-ear wireless headphones finished in matte slate navy with brushed champagne hinges and memory-foam leather ear cushions. Features adaptive active noise cancellation, 40-hour battery life, multipoint Bluetooth 5.3, and balanced studio acoustics.',
      price_cents: 18900,
      original_price_cents: 24900,
      image_url: '/src/assets/images/product_headphones_slate_1797691962345.jpg',
      visual_key: 'headphones',
      category: 'electronics',
      stock: 18,
      rating: 4.8,
      review_count: 142,
      featured: 1,
      trending: 1,
    },
    {
      name: 'Soren Wool-Blend Overcoat',
      slug: 'soren-wool-blend-overcoat',
      description:
        'A relaxed single-breasted overcoat tailored from heavyweight camel wool-blend twill. Designed with clean raglan shoulders, horn button closure, breathable viscose lining, and deep welt pockets for effortless cold-weather layering.',
      price_cents: 22900,
      original_price_cents: 29500,
      image_url: '/src/assets/images/product_overcoat_camel_1797691962524.jpg',
      visual_key: 'overcoat',
      category: 'fashion',
      stock: 11,
      rating: 4.9,
      review_count: 86,
      featured: 1,
      trending: 1,
    },
    {
      name: 'Luma Ceramic Table Lamp',
      slug: 'luma-ceramic-table-lamp',
      description:
        'Sculptural bedside and console lamp uniting a matte speckled ivory stoneware base with a brushed antique brass stem and woven linen drum shade. Diffuses a calm 2700K warm glow suitable for reading corners and living rooms.',
      price_cents: 11800,
      original_price_cents: 14500,
      image_url: '/src/assets/images/product_lamp_ceramic_1797691962654.jpg',
      visual_key: 'lamp',
      category: 'home-living',
      stock: 14,
      rating: 4.7,
      review_count: 64,
      featured: 1,
      trending: 1,
    },
    {
      name: 'Meridian Slate Wristwatch',
      slug: 'meridian-slate-wristwatch',
      description:
        'A refined 39mm analog timepiece built with a brushed 316L stainless steel case, domed sapphire crystal, matte slate-navy dial, champagne indices, and a vegetable-tanned cognac leather strap that patinates gracefully.',
      price_cents: 15900,
      original_price_cents: 19900,
      image_url: '/src/assets/images/product_watch_cognac_1797691963153.jpg',
      visual_key: 'watch',
      category: 'accessories',
      stock: 22,
      rating: 4.9,
      review_count: 119,
      featured: 1,
      trending: 1,
    },
    {
      name: 'EchoField Sage Portable Speaker',
      slug: 'echofield-sage-portable-speaker',
      description:
        'Compact 360-degree wireless speaker wrapped in muted sage-teal acoustic fabric beneath a bead-blasted aluminum control deck. Delivers room-filling warmth with IP65 splash resistance and 16 hours of playback on USB-C charge.',
      price_cents: 12900,
      original_price_cents: 16500,
      image_url: '/src/assets/images/product_speaker_sage_1797691961321.jpg',
      visual_key: 'speaker',
      category: 'electronics',
      stock: 25,
      rating: 4.6,
      review_count: 93,
      featured: 1,
      trending: 1,
    },
    {
      name: 'Nordic Mechanical Keyboard 75%',
      slug: 'nordic-mechanical-keyboard-75',
      description:
        'Low-profile wireless mechanical keyboard in anodized slate aluminum with double-shot PBT keycaps, hot-swappable tactile switches, warm white backlight, and tri-mode Bluetooth / 2.4GHz / USB-C connectivity.',
      price_cents: 14900,
      original_price_cents: 17900,
      image_url: null,
      visual_key: 'keyboard',
      category: 'electronics',
      stock: 9,
      rating: 4.8,
      review_count: 71,
      featured: 1,
      trending: 0,
    },
    {
      name: 'Arc Charging Desk Dock',
      slug: 'arc-charging-desk-dock',
      description:
        'Weighted brushed aluminum 3-in-1 magnetic wireless charging stand for phone, earbuds, and smartwatch. Engineered with braided slate-navy USB-C cable and clean angled viewing posture for distraction-free desks.',
      price_cents: 7900,
      original_price_cents: 9900,
      image_url: null,
      visual_key: 'charger',
      category: 'electronics',
      stock: 30,
      rating: 4.5,
      review_count: 48,
      featured: 0,
      trending: 1,
    },
    {
      name: 'Pulse Studio Earbuds Pro',
      slug: 'pulse-studio-earbuds-pro',
      description:
        'True wireless earbuds housed in a pebble-matte pocket case with hybrid noise cancellation, dual-beamforming call mics, spatial audio tuning, and up to 30 hours total listening time.',
      price_cents: 9900,
      original_price_cents: 12900,
      image_url: null,
      visual_key: 'earbuds',
      category: 'electronics',
      stock: 0,
      rating: 4.4,
      review_count: 57,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Harbor Merino Crewneck Knit',
      slug: 'harbor-merino-crewneck-knit',
      description:
        'Fine-gauge 100% extrafine merino wool pullover knitted in deep slate navy. Naturally breathable, pill-resistant, and structured with subtle ribbed cuffs and hem for crisp wear alone or under tailoring.',
      price_cents: 9400,
      original_price_cents: 12500,
      image_url: null,
      visual_key: 'sweater',
      category: 'fashion',
      stock: 19,
      rating: 4.7,
      review_count: 53,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Linen Relaxed Overshirt',
      slug: 'linen-relaxed-overshirt',
      description:
        'Garment-washed European flax linen overshirt in muted sage teal. Features twin chest utility pockets, matte corozo buttons, and an airy drape ideal for transitional weather and travel.',
      price_cents: 7600,
      original_price_cents: 9800,
      image_url: null,
      visual_key: 'overshirt',
      category: 'fashion',
      stock: 16,
      rating: 4.6,
      review_count: 39,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Caledon Brushed Wool Scarf',
      slug: 'caledon-brushed-wool-scarf',
      description:
        'Generously proportioned winter scarf woven from sustainably sourced brushed lambswool in warm camel sand with fine fringe ends. Soft against the skin with enduring warmth.',
      price_cents: 5400,
      original_price_cents: 6800,
      image_url: null,
      visual_key: 'scarf',
      category: 'fashion',
      stock: 28,
      rating: 4.8,
      review_count: 42,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Terra Matte Stoneware Vase Set',
      slug: 'terra-matte-stoneware-vase-set',
      description:
        'Curated duo of wheel-thrown ceramic vessels glazed in chalk white and muted sage slate. Watertight interior makes them equally suited for fresh eucalyptus stems or standalone shelf styling.',
      price_cents: 6400,
      original_price_cents: 8200,
      image_url: null,
      visual_key: 'vase',
      category: 'home-living',
      stock: 21,
      rating: 4.7,
      review_count: 34,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Atelier Cotton Waffle Throw',
      slug: 'atelier-cotton-waffle-throw',
      description:
        'Heirloom-weight organic cotton throw blanket featuring a deep architectural waffle weave in cool dove grey. Pre-washed for softness and finished with tailored double-folded edges.',
      price_cents: 8400,
      original_price_cents: 11000,
      image_url: null,
      visual_key: 'throw',
      category: 'home-living',
      stock: 12,
      rating: 4.8,
      review_count: 61,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Kyoto Pour-Over Glass Carafe',
      slug: 'kyoto-pour-over-glass-carafe',
      description:
        'Heat-resistant borosilicate glass coffee server with a sculpted walnut collar and fine-mesh stainless steel cone filter. Brews 600ml of clean, aromatic filter coffee with zero paper waste.',
      price_cents: 5800,
      original_price_cents: 7400,
      image_url: null,
      visual_key: 'carafe',
      category: 'home-living',
      stock: 17,
      rating: 4.9,
      review_count: 78,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Kestrel Full-Grain Leather Tote',
      slug: 'kestrel-full-grain-leather-tote',
      description:
        'Structured everyday carryall sewn from supple vegetable-tanned saddle leather with a padded 15-inch laptop sleeve, brass magnetic clasp, and reinforced top handles.',
      price_cents: 16800,
      original_price_cents: 21500,
      image_url: null,
      visual_key: 'tote',
      category: 'accessories',
      stock: 8,
      rating: 4.8,
      review_count: 66,
      featured: 0,
      trending: 0,
    },
    {
      name: 'Bifold Slim Card Wallet',
      slug: 'bifold-slim-card-wallet',
      description:
        'Compact pocket wallet hand-stitched in slate-navy calfskin with warm camel interior dividers, six quick-access card slots, flat bill compartment, and subtle RFID shielding layer.',
      price_cents: 4900,
      original_price_cents: 6500,
      image_url: null,
      visual_key: 'wallet',
      category: 'accessories',
      stock: 34,
      rating: 4.7,
      review_count: 89,
      featured: 0,
      trending: 0,
    },
  ];

  for (const p of products) {
    const categoryId = catMap.get(p.category)!;
    insertProduct.run(
      p.name,
      p.slug,
      p.description,
      p.price_cents,
      p.original_price_cents,
      p.image_url,
      p.visual_key,
      categoryId,
      p.stock,
      p.rating,
      p.review_count,
      p.featured,
      p.trending
    );
  }
}
