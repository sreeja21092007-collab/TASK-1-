import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  db,
  initializeDatabase,
  centsToDollars,
  FREE_DELIVERY_THRESHOLD_CENTS,
  STANDARD_DELIVERY_FEE_CENTS,
} from './server/db.ts';
import {
  SESSION_COOKIE_NAME,
  GUEST_CART_COOKIE_NAME,
  attachAuthContext,
  requireAuth,
  csrfProtection,
  hashPassword,
  verifyPassword,
  createSession,
  generateOpaqueToken,
  setCookie,
  clearCookie,
  type AuthRequest,
} from './server/auth.ts';

dotenv.config();
initializeDatabase();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface DbProductRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  original_price_cents: number;
  image_url: string | null;
  visual_key: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  stock: number;
  rating: number;
  review_count: number;
  featured: number;
  trending: number;
  created_at: string;
}

function formatProduct(row: DbProductRow) {
  const discountPercent =
    row.original_price_cents > row.price_cents
      ? Math.round(((row.original_price_cents - row.price_cents) / row.original_price_cents) * 100)
      : 0;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: centsToDollars(row.price_cents),
    original_price: centsToDollars(row.original_price_cents),
    discount_percent: discountPercent,
    image_url: row.image_url,
    visual_key: row.visual_key,
    category_id: row.category_id,
    category: row.category_name,
    category_slug: row.category_slug,
    stock: row.stock,
    in_stock: row.stock > 0,
    rating: row.rating,
    review_count: row.review_count,
    featured: Boolean(row.featured),
    trending: Boolean(row.trending),
    created_at: row.created_at,
  };
}

function getOrCreateCartId(req: AuthRequest, res: Response): number {
  if (req.user) {
    const existing = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.user.id) as
      | { id: number }
      | undefined;
    if (existing) return existing.id;
    const inserted = db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(req.user.id);
    return Number(inserted.lastInsertRowid);
  }

  let guestToken = req.guestCartToken;
  if (guestToken) {
    const existing = db.prepare('SELECT id FROM carts WHERE guest_token = ?').get(guestToken) as
      | { id: number }
      | undefined;
    if (existing) return existing.id;
  }

  guestToken = generateOpaqueToken();
  const inserted = db.prepare('INSERT INTO carts (guest_token) VALUES (?)').run(guestToken);
  setCookie(req, res, GUEST_CART_COOKIE_NAME, guestToken, 60 * 60 * 24 * 14);
  req.guestCartToken = guestToken;
  return Number(inserted.lastInsertRowid);
}

function findCartId(req: AuthRequest): number | null {
  if (req.user) {
    const existing = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.user.id) as
      | { id: number }
      | undefined;
    return existing ? existing.id : null;
  }
  if (req.guestCartToken) {
    const existing = db.prepare('SELECT id FROM carts WHERE guest_token = ?').get(req.guestCartToken) as
      | { id: number }
      | undefined;
    return existing ? existing.id : null;
  }
  return null;
}

function mergeGuestCartIntoUserCart(guestToken: string | null | undefined, userId: number): void {
  if (!guestToken) return;
  const guestCart = db.prepare('SELECT id FROM carts WHERE guest_token = ?').get(guestToken) as
    | { id: number }
    | undefined;
  if (!guestCart) return;

  let userCart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(userId) as
    | { id: number }
    | undefined;
  if (!userCart) {
    const created = db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(userId);
    userCart = { id: Number(created.lastInsertRowid) };
  }

  const guestItems = db
    .prepare(
      `SELECT ci.product_id, ci.quantity, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ?`
    )
    .all(guestCart.id) as Array<{ product_id: number; quantity: number; stock: number }>;

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const gi of guestItems) {
      if (gi.stock <= 0) continue;
      const existing = db
        .prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?')
        .get(userCart.id, gi.product_id) as { id: number; quantity: number } | undefined;
      if (existing) {
        const mergedQty = Math.min(existing.quantity + gi.quantity, gi.stock);
        db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(mergedQty, existing.id);
      } else {
        const qty = Math.min(gi.quantity, gi.stock);
        db.prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)').run(
          userCart.id,
          gi.product_id,
          qty
        );
      }
    }
    db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function buildCartResponse(cartId: number | null) {
  if (!cartId) {
    return {
      items: [],
      item_count: 0,
      subtotal: 0,
      delivery_charge: 0,
      free_delivery_threshold: centsToDollars(FREE_DELIVERY_THRESHOLD_CENTS),
      amount_for_free_delivery: centsToDollars(FREE_DELIVERY_THRESHOLD_CENTS),
      grand_total: 0,
    };
  }

  const rows = db
    .prepare(
      `SELECT ci.id, ci.product_id, ci.quantity,
              p.name, p.slug, p.price_cents, p.original_price_cents,
              p.image_url, p.visual_key, p.stock, c.name AS category_name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ci.cart_id = ?
       ORDER BY ci.id ASC`
    )
    .all(cartId) as Array<{
    id: number;
    product_id: number;
    quantity: number;
    name: string;
    slug: string;
    price_cents: number;
    original_price_cents: number;
    image_url: string | null;
    visual_key: string;
    stock: number;
    category_name: string;
  }>;

  let subtotalCents = 0;
  let itemCount = 0;

  const items = rows.map((r) => {
    const lineCents = r.price_cents * r.quantity;
    subtotalCents += lineCents;
    itemCount += r.quantity;
    return {
      id: r.id,
      product_id: r.product_id,
      name: r.name,
      slug: r.slug,
      category: r.category_name,
      image_url: r.image_url,
      visual_key: r.visual_key,
      unit_price: centsToDollars(r.price_cents),
      original_price: centsToDollars(r.original_price_cents),
      quantity: r.quantity,
      stock: r.stock,
      subtotal: centsToDollars(lineCents),
      in_stock: r.stock >= r.quantity && r.stock > 0,
    };
  });

  const deliveryChargeCents =
    subtotalCents === 0 || subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS
      ? 0
      : STANDARD_DELIVERY_FEE_CENTS;
  const remainingCents = Math.max(0, FREE_DELIVERY_THRESHOLD_CENTS - subtotalCents);

  return {
    items,
    item_count: itemCount,
    subtotal: centsToDollars(subtotalCents),
    delivery_charge: centsToDollars(deliveryChargeCents),
    free_delivery_threshold: centsToDollars(FREE_DELIVERY_THRESHOLD_CENTS),
    amount_for_free_delivery: centsToDollars(remainingCents),
    grand_total: centsToDollars(subtotalCents + deliveryChargeCents),
  };
}

function formatOrder(orderId: number, userId: number) {
  const order = db
    .prepare(
      `SELECT id, order_number, user_id, customer_name, customer_email, customer_phone,
              delivery_address, city, state, postal_code,
              subtotal_cents, delivery_charge_cents, total_amount_cents,
              payment_method, order_status, created_at
       FROM orders
       WHERE id = ? AND user_id = ?`
    )
    .get(orderId, userId) as
    | {
        id: number;
        order_number: string;
        user_id: number;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        delivery_address: string;
        city: string;
        state: string;
        postal_code: string;
        subtotal_cents: number;
        delivery_charge_cents: number;
        total_amount_cents: number;
        payment_method: string;
        order_status: string;
        created_at: string;
      }
    | undefined;

  if (!order) return null;

  const items = db
    .prepare(
      `SELECT id, product_id, product_name, product_image, product_visual_key,
              unit_price_cents, quantity, subtotal_cents
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(order.id) as Array<{
    id: number;
    product_id: number | null;
    product_name: string;
    product_image: string | null;
    product_visual_key: string;
    unit_price_cents: number;
    quantity: number;
    subtotal_cents: number;
  }>;

  const totalUnits = items.reduce((acc, i) => acc + i.quantity, 0);

  return {
    id: order.id,
    order_number: order.order_number,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone,
    delivery_address: order.delivery_address,
    city: order.city,
    state: order.state,
    postal_code: order.postal_code,
    subtotal: centsToDollars(order.subtotal_cents),
    delivery_charge: centsToDollars(order.delivery_charge_cents),
    total_amount: centsToDollars(order.total_amount_cents),
    payment_method: order.payment_method,
    order_status: order.order_status,
    item_count: totalUnits,
    created_at: order.created_at,
    items: items.map((item) => ({
      id: item.id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_image: item.product_image,
      product_visual_key: item.product_visual_key,
      unit_price: centsToDollars(item.unit_price_cents),
      quantity: item.quantity,
      subtotal: centsToDollars(item.subtotal_cents),
    })),
  };
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use('/api', attachAuthContext);
app.use('/api', csrfProtection);

// ---------------- CATEGORIES ----------------
app.get('/api/categories', (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all();
  res.json({ categories: rows });
});

// ---------------- PRODUCTS ----------------
app.get('/api/products', (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const minPriceRaw = req.query.min_price;
  const maxPriceRaw = req.query.max_price;
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';
  const featuredOnly = req.query.featured === 'true' || req.query.featured === '1';
  const trendingOnly = req.query.trending === 'true' || req.query.trending === '1';

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (search) {
    clauses.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)');
    const pattern = `%${search.toLowerCase()}%`;
    params.push(pattern, pattern, pattern);
  }

  if (category && category !== 'all') {
    clauses.push('c.slug = ?');
    params.push(category);
  }

  if (featuredOnly) clauses.push('p.featured = 1');
  if (trendingOnly) clauses.push('p.trending = 1');

  if (typeof minPriceRaw === 'string' && minPriceRaw.trim() !== '') {
    const min = Number(minPriceRaw);
    if (Number.isFinite(min) && min >= 0) {
      clauses.push('p.price_cents >= ?');
      params.push(Math.round(min * 100));
    }
  }

  if (typeof maxPriceRaw === 'string' && maxPriceRaw.trim() !== '') {
    const max = Number(maxPriceRaw);
    if (Number.isFinite(max) && max >= 0) {
      clauses.push('p.price_cents <= ?');
      params.push(Math.round(max * 100));
    }
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  let orderSql = 'ORDER BY p.featured DESC, p.id ASC';
  switch (sort) {
    case 'price_asc':
      orderSql = 'ORDER BY p.price_cents ASC, p.id ASC';
      break;
    case 'price_desc':
      orderSql = 'ORDER BY p.price_cents DESC, p.id ASC';
      break;
    case 'name_asc':
      orderSql = 'ORDER BY LOWER(p.name) ASC';
      break;
    case 'name_desc':
      orderSql = 'ORDER BY LOWER(p.name) DESC';
      break;
    case 'rating':
      orderSql = 'ORDER BY p.rating DESC, p.review_count DESC';
      break;
    default:
      break;
  }

  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ${orderSql}`
    )
    .all(...params) as unknown as DbProductRow[];

  res.json({
    count: rows.length,
    products: rows.map(formatProduct),
  });
});

app.get('/api/products/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id) as unknown as DbProductRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const related = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = ? AND p.id != ?
       ORDER BY p.featured DESC, p.rating DESC
       LIMIT 3`
    )
    .all(row.category_id, row.id) as unknown as DbProductRow[];

  res.json({
    product: formatProduct(row),
    related_products: related.map(formatProduct),
  });
});

// ---------------- AUTHENTICATION ----------------
app.get('/api/me', (req: AuthRequest, res: Response) => {
  res.json({ user: req.user || null });
});

app.post('/api/register', (req: AuthRequest, res: Response) => {
  const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const confirmPassword =
    typeof req.body?.confirm_password === 'string' ? req.body.confirm_password : '';

  const errors: Record<string, string> = {};
  if (fullName.length < 2) errors.full_name = 'Please enter your full name (at least 2 characters).';
  if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
  if (phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Please enter a valid phone number (at least 7 digits).';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must include at least one letter and one number.';
  }
  if (password !== confirmPassword) {
    errors.confirm_password = 'Passwords do not match.';
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ error: Object.values(errors)[0], field_errors: errors });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({
      error: 'An account with this email address already exists.',
      field_errors: { email: 'An account with this email address already exists.' },
    });
    return;
  }

  const passwordHash = hashPassword(password);
  const inserted = db
    .prepare('INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)')
    .run(fullName, email, phone, passwordHash);
  const userId = Number(inserted.lastInsertRowid);

  mergeGuestCartIntoUserCart(req.guestCartToken, userId);
  clearCookie(req, res, GUEST_CART_COOKIE_NAME);

  const { token, maxAgeSeconds } = createSession(userId, true);
  setCookie(req, res, SESSION_COOKIE_NAME, token, maxAgeSeconds);

  const user = db
    .prepare(
      'SELECT id, full_name, email, phone, address, city, state, postal_code, created_at FROM users WHERE id = ?'
    )
    .get(userId);

  res.status(201).json({ message: 'Account created successfully.', user });
});

app.post('/api/login', (req: AuthRequest, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const remember = Boolean(req.body?.remember);

  if (!email || !password) {
    res.status(400).json({ error: 'Please enter both your email address and password.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT id, full_name, email, phone, password_hash, address, city, state, postal_code, created_at FROM users WHERE email = ?'
    )
    .get(email) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        password_hash: string;
        address: string;
        city: string;
        state: string;
        postal_code: string;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  mergeGuestCartIntoUserCart(req.guestCartToken, row.id);
  clearCookie(req, res, GUEST_CART_COOKIE_NAME);

  if (req.sessionTokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
  }

  const { token, maxAgeSeconds } = createSession(row.id, remember);
  setCookie(req, res, SESSION_COOKIE_NAME, token, maxAgeSeconds);

  res.json({
    message: 'Signed in successfully.',
    user: {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      city: row.city,
      state: row.state,
      postal_code: row.postal_code,
      created_at: row.created_at,
    },
  });
});

app.post('/api/logout', (req: AuthRequest, res: Response) => {
  if (req.sessionTokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
  }
  clearCookie(req, res, SESSION_COOKIE_NAME);
  res.json({ message: 'Signed out successfully.' });
});

// ---------------- PROFILE ----------------
app.get('/api/profile', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

app.patch('/api/profile', requireAuth, (req: AuthRequest, res: Response) => {
  const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim() : '';
  const postalCode = typeof req.body?.postal_code === 'string' ? req.body.postal_code.trim() : '';

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (phone && phone.replace(/\D/g, '').length < 7) {
    res.status(400).json({ error: 'Please enter a valid phone number.' });
    return;
  }

  db.prepare(
    `UPDATE users
     SET full_name = ?, phone = ?, address = ?, city = ?, state = ?, postal_code = ?
     WHERE id = ?`
  ).run(fullName, phone, address, city, state, postalCode, req.user!.id);

  const updated = db
    .prepare(
      'SELECT id, full_name, email, phone, address, city, state, postal_code, created_at FROM users WHERE id = ?'
    )
    .get(req.user!.id);

  res.json({ message: 'Profile updated successfully.', user: updated });
});

// ---------------- SHOPPING CART ----------------
app.get('/api/cart', (req: AuthRequest, res: Response) => {
  const cartId = findCartId(req);
  res.json(buildCartResponse(cartId));
});

app.post('/api/cart/add', (req: AuthRequest, res: Response) => {
  const productId = Number(req.body?.product_id);
  const quantity = req.body?.quantity === undefined ? 1 : Number(req.body.quantity);

  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Please provide a valid product ID.' });
    return;
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    res.status(400).json({ error: 'Quantity must be a positive whole number.' });
    return;
  }

  const product = db
    .prepare('SELECT id, name, stock FROM products WHERE id = ?')
    .get(productId) as { id: number; name: string; stock: number } | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  if (product.stock <= 0) {
    res.status(409).json({ error: `${product.name} is currently out of stock.` });
    return;
  }

  const cartId = getOrCreateCartId(req, res);
  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?')
    .get(cartId, productId) as { id: number; quantity: number } | undefined;

  const nextQty = existing ? existing.quantity + quantity : quantity;
  if (nextQty > product.stock) {
    res.status(409).json({
      error: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} of ${product.name} available in stock.`,
    });
    return;
  }

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)').run(
      cartId,
      productId,
      nextQty
    );
  }

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);
  res.status(201).json({
    message: `Added ${product.name} to your cart.`,
    ...buildCartResponse(cartId),
  });
});

app.patch('/api/cart/update/:id', (req: AuthRequest, res: Response) => {
  const itemId = Number(req.params.id);
  const quantity = Number(req.body?.quantity);

  if (!Number.isInteger(itemId) || itemId <= 0) {
    res.status(400).json({ error: 'Invalid cart item ID.' });
    return;
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    res.status(400).json({ error: 'Quantity must be at least 1.' });
    return;
  }

  const cartId = findCartId(req);
  if (!cartId) {
    res.status(404).json({ error: 'Cart not found.' });
    return;
  }

  const item = db
    .prepare(
      `SELECT ci.id, p.name, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND ci.cart_id = ?`
    )
    .get(itemId, cartId) as { id: number; name: string; stock: number } | undefined;

  if (!item) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }

  if (quantity > item.stock) {
    res.status(409).json({
      error:
        item.stock === 0
          ? `${item.name} is currently out of stock.`
          : `Only ${item.stock} unit${item.stock === 1 ? '' : 's'} available for ${item.name}.`,
    });
    return;
  }

  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, itemId);
  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);

  res.json({
    message: 'Cart quantity updated.',
    ...buildCartResponse(cartId),
  });
});

app.delete('/api/cart/remove/:id', (req: AuthRequest, res: Response) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    res.status(400).json({ error: 'Invalid cart item ID.' });
    return;
  }

  const cartId = findCartId(req);
  if (!cartId) {
    res.status(404).json({ error: 'Cart not found.' });
    return;
  }

  const result = db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cartId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }

  db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);
  res.json({
    message: 'Item removed from cart.',
    ...buildCartResponse(cartId),
  });
});

app.delete('/api/cart/clear', (req: AuthRequest, res: Response) => {
  const cartId = findCartId(req);
  if (cartId) {
    db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cartId);
    db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);
  }
  res.json({
    message: 'Shopping cart cleared.',
    ...buildCartResponse(cartId),
  });
});

// ---------------- ORDERS ----------------
app.get('/api/orders', requireAuth, (req: AuthRequest, res: Response) => {
  const orderIds = db
    .prepare('SELECT id FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id) as Array<{ id: number }>;

  const orders = orderIds
    .map((r) => formatOrder(r.id, req.user!.id))
    .filter((o): o is NonNullable<typeof o> => o !== null);

  res.json({ orders });
});

app.get('/api/orders/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid order ID.' });
    return;
  }

  const order = formatOrder(id, req.user!.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  res.json({ order });
});

app.post('/api/orders', requireAuth, (req: AuthRequest, res: Response) => {
  const customerName =
    typeof req.body?.customer_name === 'string' ? req.body.customer_name.trim() : '';
  const customerEmail =
    typeof req.body?.customer_email === 'string' ? req.body.customer_email.trim().toLowerCase() : '';
  const customerPhone =
    typeof req.body?.customer_phone === 'string' ? req.body.customer_phone.trim() : '';
  const deliveryAddress =
    typeof req.body?.delivery_address === 'string' ? req.body.delivery_address.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim() : '';
  const postalCode = typeof req.body?.postal_code === 'string' ? req.body.postal_code.trim() : '';

  const errors: Record<string, string> = {};
  if (customerName.length < 2) errors.customer_name = 'Full customer name is required.';
  if (!EMAIL_RE.test(customerEmail)) errors.customer_email = 'Valid email address is required.';
  if (customerPhone.replace(/\D/g, '').length < 7) {
    errors.customer_phone = 'Valid phone number is required.';
  }
  if (deliveryAddress.length < 5) {
    errors.delivery_address = 'Please enter a complete delivery street address.';
  }
  if (city.length < 2) errors.city = 'City is required.';
  if (state.length < 2) errors.state = 'State or province is required.';
  if (postalCode.length < 3) errors.postal_code = 'Postal code is required.';

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ error: Object.values(errors)[0], field_errors: errors });
    return;
  }

  const cartId = findCartId(req);
  if (!cartId) {
    res.status(400).json({ error: 'Your shopping cart is empty.' });
    return;
  }

  let createdOrderId = 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    const cartRows = db
      .prepare(
        `SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
                p.name, p.price_cents, p.image_url, p.visual_key, p.stock
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.cart_id = ?
         ORDER BY ci.id ASC`
      )
      .all(cartId) as Array<{
      cart_item_id: number;
      product_id: number;
      quantity: number;
      name: string;
      price_cents: number;
      image_url: string | null;
      visual_key: string;
      stock: number;
    }>;

    if (cartRows.length === 0) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: 'Your shopping cart is empty.' });
      return;
    }

    let subtotalCents = 0;
    for (const row of cartRows) {
      if (row.stock < row.quantity) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error:
            row.stock === 0
              ? `${row.name} is out of stock. Please remove it from your cart to proceed.`
              : `Insufficient stock for ${row.name}. Only ${row.stock} left.`,
        });
        return;
      }

      const updateRes = db
        .prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?')
        .run(row.quantity, row.product_id, row.quantity);

      if (updateRes.changes !== 1) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: `Stock changed while processing ${row.name}. Please review your cart.`,
        });
        return;
      }

      subtotalCents += row.price_cents * row.quantity;
    }

    const deliveryChargeCents =
      subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS ? 0 : STANDARD_DELIVERY_FEE_CENTS;
    const totalAmountCents = subtotalCents + deliveryChargeCents;

    const countRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS max_id FROM orders').get() as {
      max_id: number;
    };
    const orderNumber = `SS-${1001 + countRow.max_id}`;

    const orderInsert = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          delivery_address, city, state, postal_code,
          subtotal_cents, delivery_charge_cents, total_amount_cents,
          payment_method, order_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Cash on Delivery', 'Confirmed')`
      )
      .run(
        orderNumber,
        req.user!.id,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        city,
        state,
        postalCode,
        subtotalCents,
        deliveryChargeCents,
        totalAmountCents
      );

    createdOrderId = Number(orderInsert.lastInsertRowid);

    const insertOrderItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, product_name, product_image, product_visual_key,
        unit_price_cents, quantity, subtotal_cents
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const row of cartRows) {
      insertOrderItem.run(
        createdOrderId,
        row.product_id,
        row.name,
        row.image_url,
        row.visual_key,
        row.price_cents,
        row.quantity,
        row.price_cents * row.quantity
      );
    }

    // Save address snapshot to user profile for convenience if not set yet
    db.prepare(
      `UPDATE users
       SET phone = CASE WHEN phone = '' THEN ? ELSE phone END,
           address = CASE WHEN address = '' THEN ? ELSE address END,
           city = CASE WHEN city = '' THEN ? ELSE city END,
           state = CASE WHEN state = '' THEN ? ELSE state END,
           postal_code = CASE WHEN postal_code = '' THEN ? ELSE postal_code END
       WHERE id = ?`
    ).run(customerPhone, deliveryAddress, city, state, postalCode, req.user!.id);

    // Clear user's cart
    db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cartId);
    db.prepare("UPDATE carts SET updated_at = datetime('now') WHERE id = ?").run(cartId);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Order transaction failed:', err);
    res.status(500).json({ error: 'Unable to process your order right now. Please try again.' });
    return;
  }

  const order = formatOrder(createdOrderId, req.user!.id);
  res.status(201).json({
    message: 'Order placed successfully.',
    order,
  });
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShopSphere server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShopSphere server:', err);
  process.exit(1);
});
