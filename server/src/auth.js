import crypto from 'node:crypto';
import { find } from './store.js';

// Password hashing: scrypt with per-user salt. No plaintext is ever stored.
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
export function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt:')) return false;
  const [, salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

// JWT (HS256) signed with node crypto — no extra dependency.
// Set JWT_SECRET in production; the dev fallback only keeps local runs working.
const SECRET = process.env.JWT_SECRET || 'wanderlantern-dev-only-secret-change-me';
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET not set — using dev fallback secret. Set JWT_SECRET before production.');
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
export function signToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: user.id, email: user.email, role: user.role, jti: crypto.randomUUID(), iat: now, exp: now + 7 * 24 * 3600 };
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = crypto.createHmac('sha256', SECRET).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}
const denylist = new Set(); // logged-out token ids (memory; tokens also expire in 7 days)
export function verifyToken(token) {
  try {
    const [head, body, sig] = String(token).split('.');
    const expected = crypto.createHmac('sha256', SECRET).update(`${head}.${body}`).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp < Math.floor(Date.now() / 1000) || denylist.has(payload.jti)) return null;
    return payload;
  } catch { return null; }
}
export const revokeToken = (payload) => { if (payload?.jti) denylist.add(payload.jti); };

export const publicUser = (u) => u && ({
  id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role,
  provider: u.provider || 'email', wishlist: u.wishlist || [], createdAt: u.createdAt,
});
export const adminEmails = () => (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
export const roleForEmail = (email) => (adminEmails().includes(email.toLowerCase()) ? 'admin' : 'customer');

function userFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const payload = verifyToken(header.slice(7));
  if (!payload) return null;
  req.tokenPayload = payload;
  return find('users', (u) => u.id === payload.sub) || null;
}
export function authOptional(req, res, next) { req.user = userFromRequest(req); next(); }
export function authRequired(req, res, next) {
  req.user = userFromRequest(req);
  if (!req.user) return res.status(403).json({ error: 'Staff login required' });
  next();
}
// Admin access: ADMIN_TOKEN header (for payment verification etc.) or an
// account whose email is listed in ADMIN_EMAILS (role = admin).
export function adminRequired(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (process.env.ADMIN_TOKEN && token && token === process.env.ADMIN_TOKEN) { req.adminVia = 'token'; return next(); }
  req.user = userFromRequest(req);
  if (req.user?.role === 'admin') { req.adminVia = 'role'; return next(); }
  return res.status(403).json({ error: 'Admin access required (set ADMIN_TOKEN or ADMIN_EMAILS on the server)' });
}
export const STAFF_ROLES = ['admin', 'manager', 'guide', 'support'];
export const isStaff = (u) => Boolean(u && STAFF_ROLES.includes(u.role));
// Role guard: ADMIN_TOKEN header counts as admin; otherwise the account role
// must be in the allowed list. Permissions are enforced here on the server,
// the UI only mirrors them.
export function requireRoles(...roles) {
  return (req, res, next) => {
    const token = req.headers['x-admin-token'];
    if (process.env.ADMIN_TOKEN && token && token === process.env.ADMIN_TOKEN) {
      req.adminVia = 'token'; req.staffRole = 'admin'; return next();
    }
    req.user = userFromRequest(req);
    if (!req.user) return res.status(403).json({ error: 'Staff login required' });
    if (req.user.role === 'admin' || roles.includes(req.user.role)) {
      req.adminVia = 'role'; req.staffRole = req.user.role; return next();
    }
    return res.status(403).json({ error: `This action needs role: ${roles.join(' or ')}` });
  };
}
export const staffRequired = requireRoles(...STAFF_ROLES);
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
export const isPhone = (s) => /^[0-9+\-\s]{10,15}$/.test(String(s || '').trim());
