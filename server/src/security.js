import { gzipSync } from 'node:zlib';

// API hardening without extra dependencies: security headers, locked CORS,
// in-memory rate limits, input sanitization, honeypot + captcha verification.
// All limits are env-tunable (RATE_LIMIT_<NAME>_MAX / _WINDOW_MS); a max of
// 0 disables that limiter. For multi-instance hosting, move the limiter and
// activity log to Redis/Mongo — the interfaces here stay the same.

export function securityHeaders(req, res, next) {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('cross-origin-resource-policy', 'cross-origin');
  // API responses are JSON/XML/text only — nothing here should ever execute.
  res.setHeader('content-security-policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if (req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production') {
    res.setHeader('strict-transport-security', 'max-age=15552000; includeSubDomains');
  }
  next();
}

// CORS locked to CLIENT_ORIGIN (comma-separated). Unset: localhost dev
// origins only. Requests without an Origin header (curl, tests, same-origin)
// are allowed; unknown browser origins get no CORS headers and are blocked
// by the browser.
export function corsOptions() {
  const configured = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  const allowed = configured.length ? configured
    : ['http://localhost:5173', 'http://localhost:4173', 'http://127.0.0.1:5173', 'http://127.0.0.1:4173',
      'http://localhost:8081', 'http://localhost:19006', 'http://127.0.0.1:8081', 'http://127.0.0.1:19006']; // + Expo web preview
  return {
    origin(origin, cb) { cb(null, !origin || allowed.includes(origin)); },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['content-type', 'authorization', 'x-admin-token', 'x-chat-key'],
    maxAge: 86400,
  };
}

export function rateLimit(name, { windowMs, max, keyBy } = {}) {
  const envMax = Number(process.env[`RATE_LIMIT_${name}_MAX`]);
  const envWindow = Number(process.env[`RATE_LIMIT_${name}_WINDOW_MS`]);
  const limit = Number.isFinite(envMax) && process.env[`RATE_LIMIT_${name}_MAX`] !== undefined ? envMax : max;
  const window_ = Number.isFinite(envWindow) && envWindow > 0 ? envWindow : windowMs;
  const hits = new Map();
  return (req, res, next) => {
    if (!limit || limit <= 0) return next();
    const now = Date.now();
    const key = `${name}:${keyBy ? keyBy(req) : req.ip || req.socket?.remoteAddress || 'unknown'}`;
    const entry = hits.get(key);
    if (!entry || now - entry.start >= window_) hits.set(key, { start: now, count: 1 });
    else entry.count += 1;
    const cur = hits.get(key);
    const retryAfter = Math.max(1, Math.ceil((cur.start + window_ - now) / 1000));
    res.setHeader('ratelimit-limit', String(limit));
    res.setHeader('ratelimit-remaining', String(Math.max(0, limit - cur.count)));
    res.setHeader('ratelimit-reset', String(retryAfter));
    if (hits.size > 10000) { // bound memory: drop expired buckets
      for (const [k, v] of hits) if (now - v.start >= window_) hits.delete(k);
    }
    if (cur.count > limit) {
      res.setHeader('retry-after', String(retryAfter));
      return res.status(429).json({ error: 'Too many requests. Please wait and try again.', retryAfterSeconds: retryAfter });
    }
    return next();
  };
}
const ipAnd = (field) => (req) => `${req.ip || ''}|${String(req.body?.[field] || '').toLowerCase()}`;
export const limiters = {
  auth: () => rateLimit('AUTH', { windowMs: 15 * 60 * 1000, max: 30, keyBy: ipAnd('email') }),
  otp: () => rateLimit('OTP', { windowMs: 15 * 60 * 1000, max: 5, keyBy: ipAnd('phone') }),
  booking: () => rateLimit('BOOKING', { windowMs: 60 * 60 * 1000, max: 20 }),
  payment: () => rateLimit('PAYMENT', { windowMs: 60 * 60 * 1000, max: 20 }),
  chat: () => rateLimit('CHAT', { windowMs: 60 * 60 * 1000, max: 120 }),
  contact: () => rateLimit('CONTACT', { windowMs: 60 * 60 * 1000, max: 10 }),
  corporate: () => rateLimit('CORPORATE', { windowMs: 60 * 60 * 1000, max: 10 }),
  lookup: () => rateLimit('LOOKUP', { windowMs: 15 * 60 * 1000, max: 30 }),
};

// Strip HTML tags + control characters from user text. React already escapes
// on render and nothing uses dangerouslySetInnerHTML; this is defence in
// depth so stored data is clean for email/CSV/admin views too. Secrets and
// tokens are never touched.
const SKIP_FIELDS = new Set(['password', 'credential', 'accessToken', 'captchaToken', 'guestKey', 'transactionId']);
export const cleanText = (v) => String(v)
  .replace(/<[^>]*>/g, ' ')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .replace(/[ \t]{2,}/g, ' ');
function cleanValue(value, key) {
  if (typeof value === 'string') return SKIP_FIELDS.has(key) ? value : cleanText(value);
  if (Array.isArray(value)) return value.map((v) => cleanValue(v, key));
  if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) value[k] = cleanValue(value[k], k);
  }
  return value;
}
export function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === 'object') cleanValue(req.body, '');
  next();
}

// Honeypot: forms render a hidden `website_url` field humans never fill.
// A filled value means a bot — reject before any handler runs.
export function honeypot(req, res, next) {
  if (req.body && typeof req.body.website_url === 'string' && req.body.website_url.trim()) {
    return res.status(400).json({ error: 'Spam check failed. Please submit the form again.' });
  }
  if (req.body) delete req.body.website_url;
  return next();
}

// Captcha (Cloudflare Turnstile or hCaptcha), config-ready: set
// TURNSTILE_SECRET_KEY (or HCAPTCHA_SECRET_KEY) on the server and
// VITE_TURNSTILE_SITE_KEY (or VITE_HCAPTCHA_SITE_KEY) on the web. Until a
// secret is set, the honeypot + rate limits above are the spam defence and
// no captcha is claimed.
export const captchaConfigured = () => Boolean(process.env.TURNSTILE_SECRET_KEY || process.env.HCAPTCHA_SECRET_KEY);
export async function verifyCaptcha(req, res, next) {
  const turnstile = process.env.TURNSTILE_SECRET_KEY;
  const secret = turnstile || process.env.HCAPTCHA_SECRET_KEY;
  if (!secret) return next();
  const token = req.body?.captchaToken;
  if (!token) return res.status(400).json({ error: 'Captcha verification is required. Please complete the captcha and try again.' });
  try {
    const url = turnstile ? 'https://challenges.cloudflare.com/turnstile/v0/siteverify' : 'https://api.hcaptcha.com/siteverify';
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, remoteip: req.ip || '' }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await r.json().catch(() => ({}));
    if (!data.success) return res.status(400).json({ error: 'Captcha verification failed. Please try again.' });
    return next();
  } catch {
    return res.status(502).json({ error: 'Captcha service unavailable. Please try again in a moment.' });
  }
}

export const normalizePhone = (p) => String(p || '').replace(/[\s-]/g, '').replace(/^\+88/, '');

// Gzip compression for text/JSON/XML responses over 1 KB (manual, no dep).
// Binary/attachment bodies already compressed by format are left alone.
export function compression(req, res, next) {
  const send = res.send.bind(res);
  res.send = (body) => {
    const accept = String(req.headers['accept-encoding'] || '');
    const type = String(res.getHeader('content-type') || '');
    const compressible = /json|text|xml|csv|javascript/.test(type);
    if (compressible && accept.includes('gzip') && !res.getHeader('content-encoding')
      && (typeof body === 'string' || Buffer.isBuffer(body)) && Buffer.byteLength(body) > 1024) {
      const gz = gzipSync(body);
      res.setHeader('content-encoding', 'gzip');
      res.setHeader('vary', 'Accept-Encoding');
      res.removeHeader('content-length');
      return send(gz);
    }
    return send(body);
  };
  next();
}

// Cache policy: public catalog/content can be cached briefly (admin edits
// appear within a minute); anything account/admin/auth is never stored.
const PUBLIC_CACHE = [/^\/api\/(spots|tours|blog|content|offers|reviews)(\/|$)/, /^\/sitemap\.xml$/, /^\/robots\.txt$/];
export function cacheHeaders(req, res, next) {
  if (req.method === 'GET' && PUBLIC_CACHE.some((re) => re.test(req.path))) {
    if (!res.getHeader('cache-control')) res.setHeader('cache-control', 'public, max-age=60, stale-while-revalidate=300');
  } else if (req.path.startsWith('/api/')) {
    res.setHeader('cache-control', 'no-store');
  }
  next();
}
