import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export const SESSION_COOKIE_NAME = 'shopsphere_sid';
export const GUEST_CART_COOKIE_NAME = 'shopsphere_cart';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  created_at: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser | null;
  sessionTokenHash?: string | null;
  guestCartToken?: string | null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isSecureRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.get('x-forwarded-proto');
  if (proto && proto.split(',')[0].trim() === 'https') return true;
  return false;
}

export function setCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeSeconds?: number
): void {
  const secure = isSecureRequest(req);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  if (typeof maxAgeSeconds === 'number') {
    parts.push(`Max-Age=${maxAgeSeconds}`);
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function clearCookie(req: Request, res: Response, name: string): void {
  setCookie(req, res, name, '', 0);
}

export function createSession(userId: number, remember: boolean): { token: string; maxAgeSeconds: number } {
  const token = generateOpaqueToken();
  const tokenHash = hashSessionToken(token);
  const maxAgeSeconds = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24; // 30d vs 24h
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, remember, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, remember ? 1 : 0, expiresAt);

  return { token, maxAgeSeconds };
}

export function attachAuthContext(req: AuthRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  req.guestCartToken = cookies[GUEST_CART_COOKIE_NAME] || null;
  req.user = null;
  req.sessionTokenHash = null;

  const rawSession = cookies[SESSION_COOKIE_NAME];
  if (!rawSession) {
    next();
    return;
  }

  const tokenHash = hashSessionToken(rawSession);
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone, u.address, u.city, u.state, u.postal_code, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (AuthUser & { expires_at: string }) | undefined;

  if (!row) {
    next();
    return;
  }

  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    next();
    return;
  }

  req.sessionTokenHash = tokenHash;
  req.user = {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    city: row.city,
    state: row.state,
    postal_code: row.postal_code,
    created_at: row.created_at,
  };
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
    return;
  }
  next();
}

export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  // Require either custom X-Requested-With header or matching Origin host
  const customHeader = req.get('x-requested-with');
  if (customHeader === 'ShopSphere') {
    next();
    return;
  }

  const origin = req.get('origin');
  const forwardedHost = req.get('x-forwarded-host') || req.get('host');
  if (origin && forwardedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === forwardedHost) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }

  // Allow non-browser same-origin test scripts without Origin/Cookie mismatch if no session cookie sent
  if (!origin && !req.headers.cookie) {
    next();
    return;
  }

  res.status(403).json({ error: 'Forbidden: cross-origin request rejected.' });
}
