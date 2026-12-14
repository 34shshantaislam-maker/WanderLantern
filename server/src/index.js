import express from 'express';
import crypto from 'node:crypto';
import cors from 'cors';
import mongoose from 'mongoose';
import { SPOTS, PACKAGES, BLOG, REVIEWS, OFFERS, spotById, pkgById } from '../../shared/data.js';
import * as models from './models.js';
import { state, insert, update, remove, find, filter, genId, nowIso, setDbReady, isDbReady, loadFromMongo, seatsLeft, adjustSeats, setSeats, availability } from './store.js';
import { COUPONS, OFFER_KINDS, couponCheck, priceBooking, refundFor } from './pricing.js';
import { queueEmail, queueReminders, emailsForBooking, smtpConfigured } from './mailer.js';
import { SITE_URL, sitemapEntries, buildSitemapXml, buildRobotsTxt } from '../../shared/seo.js';
import { securityHeaders, corsOptions, limiters, sanitizeBody, honeypot, verifyCaptcha, captchaConfigured, normalizePhone, compression, cacheHeaders } from './security.js';
import { hashPassword, verifyPassword, signToken, revokeToken, publicUser, roleForEmail, authRequired, authOptional, adminRequired, requireRoles, staffRequired, STAFF_ROLES, isEmail, isPhone } from './auth.js';

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : process.env.TRUST_PROXY);
app.use(securityHeaders);
app.use(cors(corsOptions()));
app.use(express.json({ limit: '200kb' }));
app.use(compression);
app.use(cacheHeaders);
app.use(sanitizeBody);
app.use(honeypot);

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
      setDbReady({ users: models.User, bookings: models.Booking, messages: models.Message, payments: models.Payment, waitlist: models.Waitlist, reviews: models.Review, emails: models.Email, corporateRequests: models.CorporateRequest, tourEdits: models.TourEdit, spotEdits: models.SpotEdit, coupons: models.Coupon, chatThreads: models.ChatThread, chatMessages: models.ChatMessage, blogPosts: models.BlogPost, activityLog: models.ActivityLog, pushTokens: models.PushToken });
      await loadFromMongo();
      seedCoupons(); seedBlog();
      console.log('MongoDB connected');
    })
    .catch((e) => console.warn('MongoDB unavailable, using seed/memory fallback:', e.message));
}

// Admin edits overlay the seed catalog: price/discount/active/guide per tour,
// active/rating per spot. Public API always serves the effective values.
export const tourEdit = (id) => find('tourEdits', (e) => e.id === id);
export const spotEdit = (id) => find('spotEdits', (e) => e.id === id);
export function effectivePkg(p) {
  if (!p) return p;
  const e = tourEdit(p.id);
  if (!e) return { ...p, active: true };
  return { ...p, price: e.price ?? p.price, discount: e.discount ?? p.discount,
    active: e.active !== false, guideId: e.guideId || '', guideName: e.guideName || '' };
}
export function effectiveSpot(sp) {
  if (!sp) return sp;
  const e = spotEdit(sp.id);
  if (!e) return { ...sp, active: true };
  return { ...sp, active: e.active !== false, rating: e.rating ?? sp.rating };
}
export const livePkg = (id) => { const p = effectivePkg(pkgById(id)); return p && p.active && effectiveSpot(spotById(p.spotId)).active ? p : null; };
export const liveSpot = (id) => { const sp = effectiveSpot(spotById(id)); return sp && sp.active ? sp : null; };

export function seedCoupons() {
  for (const [code, c] of Object.entries(COUPONS)) {
    if (!find('coupons', (x) => x.code === code)) {
      insert('coupons', { id: `CPN-${code}`, code, percent: c.percent, label: c.label, labelBn: '',
        kind: c.kind, active: true, expiresAt: '', usageLimit: 0, usedCount: 0,
        minPeople: c.minPeople || 0, minDaysBefore: c.minDaysBefore || 0, maxDiscount: 0, createdAt: nowIso() });
    }
  }
}
seedCoupons();
const CONTENT_SEED = [
  { id: 'tip-best-time', kind: 'tip', title: 'Best Time to Visit Each Spot', titleBn: 'কোন স্পটে কখন যাবেন', cat: 'Tips', mins: 3,
    excerpt: 'Sea in winter, haor in monsoon, hills almost all year — the simple season map.',
    body: ['Sea beaches and islands (Cox\'s Bazar, Saint Martin, Kuakata) are best November to February: calm sea, clear sky, boat services running.', 'Haor and wetlands (Tanguar Haor, Ratargul) come alive in monsoon, July to October, when water is high and clear.', 'Hills (Sajek, Bandarban, Nilgiri) work most of the year. October to February gives sea-of-clouds mornings; monsoon gives green hills but slippery roads.', 'Tea gardens and Sylhet waterfalls peak in monsoon. The Sundarbans is a winter trip: November to February for calm rivers and wildlife.'] },
  { id: 'tip-advance-booking', kind: 'tip', title: 'How the 20% Advance Works', titleBn: '২০% অগ্রিম কীভাবে কাজ করে', cat: 'Tips', mins: 2,
    excerpt: 'Pay 20% online to confirm seats, 80% cash on tour day — no hidden charges.',
    body: ['Choose your package and departure date, then submit the booking form. You get a booking ID instantly.', 'Pay the 20% advance by bKash, Nagad, Rocket, card or bank and submit the transaction ID. Our team verifies it and confirms your seats by email/phone.', 'The remaining 80% is cash on tour day before departure. Cancel 5+ days before the tour and 50% of the advance is refunded; inside 5 days there is no refund.'] },
  { id: 'tip-hill-road', kind: 'tip', title: 'Hill Road Travel: Stay Comfortable', titleBn: 'পাহাড়ি পথে আরামে ভ্রমণ', cat: 'Tips', mins: 3,
    excerpt: 'Motion sickness, jeep rides and what to keep in your day bag for Sajek and Bandarban.',
    body: ['Hill roads wind a lot. Eat light before the jeep ride, sit near the front, and keep motion-sickness medicine and water in your day bag.', 'Carry cash — card payment and ATMs are rare in the hills. Download offline maps and keep a power bank charged.', 'Evenings get cool at altitude. A light jacket is useful in every season.'] },
  { id: 'packing-beach', kind: 'packing', title: 'Beach Trip Packing List', titleBn: 'সৈকত ভ্রমণের প্যাকিং লিস্ট', cat: 'Packing', mins: 2,
    excerpt: 'For Cox\'s Bazar, Saint Martin, Kuakata and island trips.',
    body: ['Clothes: light breathable outfits, swimwear, sleepwear, a hat and sunglasses.', 'Beach gear: strong sunscreen, sandals, a dry bag for phone and wallet, a small towel.', 'Health: regular medicine, ORS, basic first aid, insect repellent.', 'Documents and money: NID copy, booking confirmation, small cash for local transport and snacks.'] },
  { id: 'packing-hills', kind: 'packing', title: 'Hill Trip Packing List', titleBn: 'পাহাড় ভ্রমণের প্যাকিং লিস্ট', cat: 'Packing', mins: 2,
    excerpt: 'For Sajek, Bandarban, Nilgiri, Boga Lake and Keokradong.',
    body: ['Clothes: layers, a light jacket, rain cover in monsoon, comfortable walking shoes with grip.', 'Gear: power bank, torch, water bottle, small day bag for jeep rides.', 'Health: motion-sickness medicine, regular medicine, ORS, band-aids.', 'Documents and money: NID copy (needed at hill check-posts), booking confirmation, enough cash.'] },
];
export function seedBlog() {
  for (const b of BLOG) {
    if (!find('blogPosts', (x) => x.id === b.id)) {
      insert('blogPosts', { ...b, kind: 'blog', excerptBn: '', published: true, createdAt: nowIso() });
    }
  }
  for (const c of CONTENT_SEED) {
    if (!find('blogPosts', (x) => x.id === c.id)) {
      insert('blogPosts', { ...c, excerptBn: '', published: true, createdAt: nowIso() });
    }
  }
}
seedBlog();

// Activity log: auth events, payment verification, cancellations and every
// successful admin mutation. Admin-only view at GET /api/admin/activity.
export function logActivity(req, action, detail = '') {
  const entry = insert('activityLog', { id: genId('ACT'), action,
    actor: req?.user?.email || (req?.adminVia === 'token' ? 'admin-token' : 'guest'),
    role: req?.staffRole || req?.user?.role || '', detail: String(detail).slice(0, 300),
    ip: req?.ip || '', createdAt: nowIso() });
  if (state.activityLog.length > 1000) state.activityLog.splice(0, state.activityLog.length - 1000);
  return entry;
}
app.use('/api/admin', (req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 400) logActivity(req, `admin.${req.method.toLowerCase()} ${req.baseUrl}${req.path}`, '');
    });
  }
  next();
});

// Dynamic sitemap/robots: static pages + live spots/tours + published posts.
// Base URL: SITE_URL env, else the request origin (correct behind a proxy
// once trust proxy is set), else the target domain.
export const siteBase = (req) => (process.env.SITE_URL || (req ? `${req.protocol}://${req.get('host')}` : '') || SITE_URL).replace(/\/$/, '');
app.get('/sitemap.xml', (req, res) => {
  const entries = sitemapEntries({
    spots: SPOTS.map(effectiveSpot).filter((x) => x.active),
    packages: PACKAGES.map(effectivePkg).filter((p) => p.active && effectiveSpot(spotById(p.spotId)).active),
    posts: state.blogPosts.filter((b) => b.published !== false),
  });
  res.setHeader('content-type', 'application/xml; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=3600');
  res.send(buildSitemapXml(siteBase(req), entries));
});
app.get('/robots.txt', (req, res) => {
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.send(buildRobotsTxt(siteBase(req)));
});
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'wanderlantern-api', db: isDbReady() ? 'mongodb' : 'seed-fallback', spots: SPOTS.length, packages: PACKAGES.length }));
app.get('/api/spots', (req, res) => res.json(SPOTS.map(effectiveSpot).filter((x) => x.active)));
app.get('/api/spots/:id', (req, res) => { const s = liveSpot(req.params.id); return s ? res.json({ ...s, packages: PACKAGES.filter(p => p.spotId === s.id).map(effectivePkg).filter(p => p.active) }) : res.status(404).json({ error: 'Spot not found' }); });
app.get('/api/tours', (req, res) => {
  let list = PACKAGES.map(effectivePkg).filter(p => p.active && effectiveSpot(spotById(p.spotId)).active).map(p => ({ ...p, spot: effectiveSpot(spotById(p.spotId)) }));
  const { q, spot, type, tier, maxPrice, days, minRating, spotType } = req.query;
  if (q) list = list.filter(p => (p.name + p.spot.name).toLowerCase().includes(q.toLowerCase()));
  if (spot) list = list.filter(p => p.spotId === spot);
  if (type) list = list.filter(p => p.type === type);
  if (tier) list = list.filter(p => p.tier === tier);
  if (maxPrice) list = list.filter(p => p.price * (1 - p.discount / 100) <= +maxPrice);
  if (days) list = list.filter(p => p.days === +days);
  if (minRating) list = list.filter(p => p.rating >= +minRating);
  if (spotType) list = list.filter(p => p.spot.type === spotType);
  res.json(list);
});
app.get('/api/tours/:id', (req, res) => { const p = livePkg(req.params.id); return p ? res.json({ ...p, departures: availability(p), spot: effectiveSpot(spotById(p.spotId)) }) : res.status(404).json({ error: 'Tour not found' }); });
app.get('/api/tours/:id/availability', (req, res) => { const p = livePkg(req.params.id); return p ? res.json({ tourId: p.id, departures: availability(p) }) : res.status(404).json({ error: 'Tour not found' }); });
app.post('/api/coupons/validate', (req, res) => {
  const { code, tourId, date, people } = req.body || {};
  const pkg = livePkg(tourId);
  if (!pkg || !date || !people) return res.status(400).json({ error: 'code, tourId, date and people are required' });
  const check = couponCheck(code, { date, people: +people }, state.coupons);
  if (!check.ok) return res.status(400).json({ error: check.error });
  res.json({ ok: true, code: check.code, percent: check.percent, label: check.label, kind: check.kind,
    ...priceBooking(pkg, +people, check.percent, check.maxDiscount) });
});
app.get('/api/blog', (req, res) => {
  const kind = req.query.kind || 'blog';
  res.json(state.blogPosts.filter((b) => b.published !== false && (kind === 'all' || b.kind === kind)));
});
app.get('/api/content', (req, res) => {
  const kind = req.query.kind;
  res.json(state.blogPosts.filter((b) => b.published !== false && b.kind !== 'blog' && (!kind || b.kind === kind)));
});
app.get('/api/blog/:id', (req, res) => {
  const b = find('blogPosts', (x) => x.id === req.params.id && x.published !== false);
  return b ? res.json(b) : res.status(404).json({ error: 'Post not found' });
});
app.get('/api/reviews', (req, res) => res.json(REVIEWS));
app.get('/api/offers', (req, res) => {
  const kindTitle = { coupon: 'Coupon codes', seasonal: 'Seasonal offers', 'early-bird': 'Early bird', group: 'Group discount', referral: 'Referral reward' };
  const kindTitleBn = { coupon: 'কুপন কোড', seasonal: 'সিজনাল অফার', 'early-bird': 'আর্লি বার্ড', group: 'গ্রুপ ডিসকাউন্ট', referral: 'রেফারেল রিওয়ার্ড' };
  res.json(state.coupons.filter((c) => c.active !== false).map((c) => {
    const seed = OFFERS.find((o) => o.code === c.code);
    const cond = [c.minPeople ? `${c.minPeople}+ people` : '', c.minDaysBefore ? `book ${c.minDaysBefore}+ days ahead` : '',
      c.expiresAt ? `until ${c.expiresAt}` : '', c.maxDiscount ? `up to ৳${c.maxDiscount} off` : ''].filter(Boolean).join(' · ');
    return { id: c.id, code: c.code, kind: c.kind, percent: c.percent,
      title: seed?.title || kindTitle[c.kind] || c.label, titleBn: seed?.titleBn || kindTitleBn[c.kind] || c.label,
      desc: `${c.label} with code ${c.code}.${cond ? ` Conditions: ${cond}.` : ''}`,
      minPeople: c.minPeople || 0, minDaysBefore: c.minDaysBefore || 0, expiresAt: c.expiresAt || '' };
  }));
});

// ---------- Auth: email + password, Google/Facebook config-ready ----------
app.get('/api/auth/providers', (req, res) => res.json({
  email: true, captcha: captchaConfigured(), otp: Boolean(process.env.OTP_PROVIDER),
  google: Boolean(process.env.GOOGLE_CLIENT_ID),
  facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
}));
app.post('/api/auth/signup', limiters.auth(), verifyCaptcha, (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name?.trim() || !isEmail(email)) return res.status(400).json({ error: 'Valid name and email are required' });
  if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  if (phone && !isPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });
  const cleanEmail = email.trim().toLowerCase();
  const existing = find('users', (u) => u.email === cleanEmail);
  if (existing && existing.provider !== 'invited') return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
  if (existing) { // staff invited by email: claim the record, keep the role
    existing.name = name.trim(); existing.phone = phone?.trim() || existing.phone || '';
    existing.passwordHash = hashPassword(password); existing.provider = 'email';
    if (roleForEmail(cleanEmail) === 'admin') existing.role = 'admin';
    update('users', existing);
    return res.status(201).json({ ok: true, token: signToken(existing), user: publicUser(existing) });
  }
  const user = insert('users', {
    id: genId('USR'), name: name.trim(), email: cleanEmail, phone: phone?.trim() || '',
    passwordHash: hashPassword(password), provider: 'email', role: roleForEmail(cleanEmail),
    wishlist: [], createdAt: nowIso(),
  });
  logActivity({ user, ip: req.ip }, 'auth.signup', user.email);
  res.status(201).json({ ok: true, token: signToken(user), user: publicUser(user) });
});
app.post('/api/auth/login', limiters.auth(), (req, res) => {
  const { email, password } = req.body || {};
  const user = find('users', (u) => u.email === String(email || '').trim().toLowerCase());
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  user.role = roleForEmail(user.email) === 'admin' ? 'admin' : user.role;
  update('users', user);
  logActivity({ user, ip: req.ip }, 'auth.login', user.email);
  res.json({ ok: true, token: signToken(user), user: publicUser(user) });
});
app.post('/api/auth/logout', authRequired, (req, res) => { revokeToken(req.tokenPayload); res.json({ ok: true }); });
// Phone OTP login, config-ready: needs an SMS provider account (e.g. a BD
// SMS gateway) in OTP_PROVIDER + OTP_API_KEY, then a send/verify integration
// in this section (store hashed code + expiry + attempt count per phone).
// Until then it honestly returns 501 — no code is sent or faked.
const otpPending = (res) => res.status(501).json({
  error: 'Phone OTP login setup pending: connect an SMS provider (OTP_PROVIDER + OTP_API_KEY on the server) to enable it. Email login works now.',
  setupPending: true,
});
app.post('/api/auth/otp/request', limiters.otp(), (req, res) => {
  if (!isPhone(req.body?.phone)) return res.status(400).json({ error: 'Valid phone number is required' });
  return otpPending(res);
});
app.post('/api/auth/otp/verify', limiters.otp(), (req, res) => {
  if (!isPhone(req.body?.phone) || !req.body?.code) return res.status(400).json({ error: 'Phone number and code are required' });
  return otpPending(res);
});
app.get('/api/auth/me', authRequired, (req, res) => res.json({ user: publicUser(req.user) }));
app.patch('/api/auth/me', authRequired, (req, res) => {
  const { name, phone } = req.body || {};
  if (name !== undefined && !name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
  if (phone && !isPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });
  if (name !== undefined) req.user.name = name.trim();
  if (phone !== undefined) req.user.phone = phone.trim();
  update('users', req.user);
  res.json({ ok: true, user: publicUser(req.user) });
});
// Google/Facebook sign-in. Honest states: without server keys this returns a
// clear setup-pending error; with keys it verifies the provider token for real
// (Google tokeninfo / Facebook debug_token) before creating a session.
app.post('/api/auth/oauth/:provider', limiters.auth(), async (req, res) => {
  const provider = req.params.provider;
  const { credential, accessToken } = req.body || {};
  try {
    let profile = null;
    if (provider === 'google') {
      if (!process.env.GOOGLE_CLIENT_ID) return res.status(501).json({ error: 'Google login setup pending: set GOOGLE_CLIENT_ID (server) and VITE_GOOGLE_CLIENT_ID (web).', setupPending: true });
      if (!credential) return res.status(400).json({ error: 'Google credential is required' });
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      const info = await r.json();
      if (!r.ok || info.aud !== process.env.GOOGLE_CLIENT_ID || !info.email) return res.status(401).json({ error: 'Google token verification failed' });
      profile = { providerId: info.sub, email: info.email.toLowerCase(), name: info.name || info.email.split('@')[0] };
    } else if (provider === 'facebook') {
      if (!process.env.FACEBOOK_APP_ID || !process.env.FACEBOOK_APP_SECRET) return res.status(501).json({ error: 'Facebook login setup pending: set FACEBOOK_APP_ID + FACEBOOK_APP_SECRET (server) and VITE_FACEBOOK_APP_ID (web).', setupPending: true });
      if (!accessToken) return res.status(400).json({ error: 'Facebook access token is required' });
      const appToken = `${process.env.FACEBOOK_APP_ID}|${process.env.FACEBOOK_APP_SECRET}`;
      const dbg = await (await fetch(`https://graph.facebook.com/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(appToken)}`)).json();
      if (!dbg.data?.is_valid || String(dbg.data.app_id) !== String(process.env.FACEBOOK_APP_ID)) return res.status(401).json({ error: 'Facebook token verification failed' });
      const me = await (await fetch(`https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`)).json();
      if (!me.email) return res.status(400).json({ error: 'Facebook account has no email permission; please sign up with email.' });
      profile = { providerId: me.id, email: me.email.toLowerCase(), name: me.name || me.email.split('@')[0] };
    } else return res.status(404).json({ error: 'Unknown provider' });

    let user = find('users', (u) => u.email === profile.email);
    if (!user) {
      user = insert('users', {
        id: genId('USR'), name: profile.name, email: profile.email, phone: '',
        passwordHash: '', provider, providerId: profile.providerId,
        role: roleForEmail(profile.email), wishlist: [], createdAt: nowIso(),
      });
    }
    res.json({ ok: true, token: signToken(user), user: publicUser(user) });
  } catch (e) { res.status(502).json({ error: `Provider verification unavailable: ${e.message}` }); }
});

app.post('/api/bookings', limiters.booking(), verifyCaptcha, authOptional, async (req, res) => {
  const { tourId, date, couponCode } = req.body || {};
  const people = Number(req.body?.people);
  const name = (req.body?.name || req.user?.name || '').trim();
  const phone = (req.body?.phone || req.user?.phone || '').trim();
  const email = (req.body?.email || req.user?.email || '').trim().toLowerCase();
  const pkg = livePkg(tourId);
  if (!pkg) return res.status(400).json({ error: 'Valid tourId is required' });
  if (!name || !isPhone(phone)) return res.status(400).json({ error: 'Valid name and phone number are required' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (!Number.isInteger(people) || people < 1 || people > 40) return res.status(400).json({ error: 'People must be between 1 and 40' });
  const dep = pkg.departures.find(d => d.date === date);
  if (!dep) return res.status(400).json({ error: 'Invalid departure date' });
  const left = seatsLeft(tourId, date) ?? dep.seatsLeft;
  if (people > left) return res.status(409).json({ error: left === 0 ? 'This date is fully booked. Join the waitlist.' : `Only ${left} seats left on this date`, seatsLeft: left, waitlistAvailable: true });
  const duplicate = find('bookings', (b) => b.tourId === tourId && b.date === date
    && ['requested', 'confirmed'].includes(b.status)
    && normalizePhone(b.phone) === normalizePhone(phone));
  if (duplicate) return res.status(409).json({ error: `This phone number already has an active booking (${duplicate.id}) for this tour and date. Use booking lookup, or contact us to change it.`, bookingId: duplicate.id, duplicate: true });
  const coupon = couponCheck(couponCode, { date, people }, state.coupons);
  if (!coupon.ok) return res.status(400).json({ error: coupon.error });
  const price = priceBooking(pkg, people, coupon.percent, coupon.maxDiscount);
  const booking = insert('bookings', {
    id: genId('WL'), userId: req.user?.id || '', tourId, tourName: pkg.name, date, people,
    name, phone, email, ...price, couponCode: coupon.code || '',
    status: 'requested', paymentStatus: 'unpaid', lang: req.body?.lang === 'bn' ? 'bn' : 'en', createdAt: nowIso(),
  });
  if (coupon.coupon) { coupon.coupon.usedCount = (coupon.coupon.usedCount || 0) + 1; update('coupons', coupon.coupon); }
  const seatsLeftAfter = adjustSeats(tourId, date, -people);
  const emailResult = await queueEmail({ to: booking.email, lang: booking.lang, template: 'booking_confirmation', data: booking, bookingId: booking.id });
  res.status(201).json({ ok: true, booking, seatsLeft: seatsLeftAfter, email: emailResult,
    note: 'Booking created. Pay the 20% advance to confirm; 80% is cash on tour day.' });
});

// ---------- Payment layer: manual verification / sandbox, never auto-paid ----------
// Real gateway (bKash merchant / SSLCommerz etc.) needs the owner's merchant
// account. Until PAYMENT_GATEWAY is configured, customers send the 20% advance
// manually and submit the transaction ID; an admin verifies it. A payment is
// NEVER marked verified automatically.
export const PAYMENT_METHODS = ['bkash', 'nagad', 'rocket', 'card', 'bank'];
app.get('/api/payments/methods', (req, res) => res.json({
  mode: process.env.PAYMENT_GATEWAY ? 'gateway-configured' : 'manual-verification',
  gateway: process.env.PAYMENT_GATEWAY || null,
  methods: [
    { id: 'bkash', label: 'bKash', sendTo: process.env.BKASH_NUMBER || '', needsTransactionId: true },
    { id: 'nagad', label: 'Nagad', sendTo: process.env.NAGAD_NUMBER || '', needsTransactionId: true },
    { id: 'rocket', label: 'Rocket', sendTo: process.env.ROCKET_NUMBER || '', needsTransactionId: true },
    { id: 'card', label: 'Card', sendTo: '', needsTransactionId: false, note: 'Payment link sent by team (gateway activation pending)' },
    { id: 'bank', label: 'Bank transfer', sendTo: process.env.BANK_DETAILS || '', needsTransactionId: true },
  ],
}));
export function bookingAccess(req, booking) {
  if (!booking) return false;
  if (req.user && booking.userId && booking.userId === req.user.id) return true;
  const phone = req.body?.phone || req.query?.phone;
  return Boolean(phone && phone === booking.phone);
}
app.post('/api/bookings/:id/payments', limiters.payment(), authOptional, (req, res) => {
  const booking = find('bookings', (b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (!bookingAccess(req, booking)) return res.status(403).json({ error: 'This booking belongs to another account. Log in, or provide the booking phone number.' });
  if (booking.status === 'cancelled') return res.status(409).json({ error: 'Booking is cancelled' });
  if (booking.paymentStatus === 'verified') return res.status(409).json({ error: 'Advance already verified for this booking' });
  const { method, transactionId, payerNumber } = req.body || {};
  if (!PAYMENT_METHODS.includes(method)) return res.status(400).json({ error: 'Choose a payment method: bKash, Nagad, Rocket, card or bank' });
  if (method !== 'card' && (!transactionId || String(transactionId).trim().length < 6)) {
    return res.status(400).json({ error: 'Transaction ID (at least 6 characters) is required for manual verification' });
  }
  const txn = String(transactionId || '').trim().toUpperCase();
  if (txn) {
    const dupTxn = find('payments', (p) => p.status !== 'failed'
      && String(p.transactionId || '').trim().toUpperCase() === txn);
    if (dupTxn) return res.status(409).json({ error: 'This transaction ID has already been submitted. If you paid again, contact us with both receipts.', duplicate: true });
  }
  const payment = insert('payments', {
    id: genId('PAY'), bookingId: booking.id, userId: booking.userId || req.user?.id || '',
    method, amount: booking.advance, transactionId: String(transactionId || '').trim(),
    payerNumber: String(payerNumber || '').trim(),
    status: 'pending_verification', mode: process.env.PAYMENT_GATEWAY ? 'gateway-configured' : 'manual-verification',
    createdAt: nowIso(),
  });
  booking.paymentStatus = 'pending_verification';
  update('bookings', booking);
  res.status(201).json({ ok: true, payment, booking,
    note: 'Payment submitted for manual verification. Booking confirms only after our team verifies it.' });
});
app.get('/api/bookings/:id/payments', authOptional, (req, res) => {
  const booking = find('bookings', (b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (!bookingAccess(req, booking)) return res.status(403).json({ error: 'Access denied' });
  res.json(filter('payments', (p) => p.bookingId === booking.id));
});
// Admin verification (ADMIN_TOKEN header or admin-role account).
app.get('/api/admin/payments', requireRoles('admin','manager'), (req, res) => {
  const list = req.query.status ? filter('payments', (p) => p.status === req.query.status) : state.payments;
  res.json(list);
});
app.patch('/api/admin/payments/:id', requireRoles('admin','manager'), async (req, res) => {
  const payment = find('payments', (p) => p.id === req.params.id);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  const { status, note } = req.body || {};
  if (!['verified', 'failed'].includes(status)) return res.status(400).json({ error: 'status must be verified or failed' });
  payment.status = status;
  payment.verifiedBy = req.adminVia === 'token' ? 'admin-token' : req.user.email;
  payment.verifiedAt = nowIso();
  if (note) payment.note = note;
  update('payments', payment);
  logActivity(req, `payment.${status}`, `${payment.id} booking ${payment.bookingId} ${payment.method} ৳${payment.amount}`);
  const booking = find('bookings', (b) => b.id === payment.bookingId);
  if (booking) {
    booking.paymentStatus = status;
    if (status === 'verified' && booking.status === 'requested') booking.status = 'confirmed';
    update('bookings', booking);
    if (status === 'verified') await queueEmail({ to: booking.email, lang: booking.lang, template: 'payment_verified', data: booking, bookingId: booking.id });
  }
  res.json({ ok: true, payment, booking });
});


// ---------- My bookings, cancellation policy, waitlist ----------
const bookingView = (b) => ({ ...b, refundPreview: b.status === 'cancelled' ? null : refundFor(b),
  payments: filter('payments', (p) => p.bookingId === b.id), emails: emailsForBooking(b.id) });
app.get('/api/my/bookings', authRequired, (req, res) => {
  res.json(filter('bookings', (b) => b.userId === req.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(bookingView));
});
app.post('/api/bookings/lookup', limiters.lookup(), (req, res) => {
  const { id, phone } = req.body || {};
  const booking = find('bookings', (b) => b.id === String(id || '').trim().toUpperCase());
  if (!booking || booking.phone !== phone) return res.status(404).json({ error: 'Booking not found for that ID and phone number' });
  res.json({ booking: bookingView(booking) });
});
app.get('/api/bookings/:id', authOptional, (req, res) => {
  const booking = find('bookings', (b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (!bookingAccess(req, booking)) return res.status(403).json({ error: 'Access denied' });
  res.json({ booking: bookingView(booking) });
});
function promoteWaitlist(tourId, date) {
  let left = seatsLeft(tourId, date) ?? 0;
  const promoted = [];
  for (const w of filter('waitlist', (x) => x.tourId === tourId && x.date === date && x.status === 'waiting')) {
    if (w.people <= left) {
      w.status = 'seat_available'; w.notifiedAt = nowIso();
      w.note = 'A seat opened for your date. Please book now to confirm — the seat is not held.';
      update('waitlist', w); promoted.push(w); left -= w.people;
    }
  }
  return promoted;
}
app.post('/api/bookings/:id/cancel', authOptional, async (req, res) => {
  const booking = find('bookings', (b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (!bookingAccess(req, booking)) return res.status(403).json({ error: 'Access denied' });
  if (booking.status === 'cancelled') return res.status(409).json({ error: 'Booking is already cancelled' });
  if (booking.status === 'completed') return res.status(409).json({ error: 'Completed tours cannot be cancelled' });
  const { daysUntilTour, eligible, refundAmount } = refundFor(booking);
  booking.status = 'cancelled'; booking.cancelledAt = nowIso();
  booking.refundAmount = refundAmount;
  booking.refundStatus = !eligible ? 'no-refund-inside-5-days'
    : booking.paymentStatus === 'verified' ? 'refund-pending' : 'no-verified-payment-to-refund';
  update('bookings', booking);
  logActivity(req, 'booking.cancel', `${booking.id} refund ৳${refundAmount} (${booking.refundStatus})`);
  const seatsLeftAfter = adjustSeats(booking.tourId, booking.date, booking.people);
  const promoted = promoteWaitlist(booking.tourId, booking.date);
  await queueEmail({ to: booking.email, lang: booking.lang, template: 'booking_cancelled', data: booking, bookingId: booking.id });
  for (const w of promoted) await queueEmail({ to: w.email, lang: w.lang, template: 'waitlist_seat_available', data: w });
  res.json({ ok: true, booking: bookingView(booking), daysUntilTour, refundAmount,
    refundStatus: booking.refundStatus, seatsLeft: seatsLeftAfter,
    waitlistPromoted: promoted.length,
    note: eligible
      ? `Cancelled ${daysUntilTour} days before tour: 50% of advance (${refundAmount} BDT) refund applies.`
      : 'Cancelled inside 5 days of tour: no refund and no date change, per policy.' });
});
app.post('/api/waitlist', limiters.booking(), authOptional, async (req, res) => {
  const { tourId, date } = req.body || {};
  const people = Number(req.body?.people);
  const name = (req.body?.name || req.user?.name || '').trim();
  const phone = (req.body?.phone || req.user?.phone || '').trim();
  const email = (req.body?.email || req.user?.email || '').trim().toLowerCase();
  const pkg = livePkg(tourId);
  if (!pkg || !pkg.departures.some((d) => d.date === date)) return res.status(400).json({ error: 'Valid tour and departure date are required' });
  if (!name || !isPhone(phone)) return res.status(400).json({ error: 'Valid name and phone number are required' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (!Number.isInteger(people) || people < 1 || people > 40) return res.status(400).json({ error: 'People must be between 1 and 40' });
  const left = seatsLeft(tourId, date) ?? 0;
  if (people <= left) return res.status(400).json({ error: `Seats are available (${left} left) — please book directly instead of joining the waitlist.`, seatsLeft: left });
  const entry = insert('waitlist', { id: genId('WAIT'), userId: req.user?.id || '', tourId, tourName: pkg.name,
    date, people, name, phone, email, status: 'waiting', lang: req.body?.lang === 'bn' ? 'bn' : 'en', createdAt: nowIso() });
  const emailResult = await queueEmail({ to: entry.email, lang: entry.lang, template: 'waitlist_joined', data: entry });
  res.status(201).json({ ok: true, waitlist: entry, email: emailResult, position: filter('waitlist', (w) => w.tourId === tourId && w.date === date && w.status === 'waiting').length });
});
app.get('/api/my/waitlist', authRequired, (req, res) => {
  res.json(filter('waitlist', (w) => w.userId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});
app.delete('/api/waitlist/:id', authOptional, (req, res) => {
  const entry = find('waitlist', (w) => w.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Waitlist entry not found' });
  const phone = req.body?.phone || req.query?.phone;
  if (!((req.user && entry.userId === req.user.id) || (phone && phone === entry.phone))) {
    return res.status(403).json({ error: 'Access denied' });
  }
  entry.status = 'cancelled'; update('waitlist', entry);
  res.json({ ok: true, waitlist: entry });
});
// Admin booking status update lives in the admin panel section below.


// ---------- Wishlist (account-synced) + verified reviews ----------
app.get('/api/wishlist', authRequired, (req, res) => res.json({ tourIds: req.user.wishlist || [] }));
app.put('/api/wishlist', authRequired, (req, res) => {
  const ids = Array.isArray(req.body?.tourIds) ? req.body.tourIds.filter((id) => pkgById(id)) : null;
  if (!ids) return res.status(400).json({ error: 'tourIds array is required' });
  req.user.wishlist = [...new Set(ids)];
  update('users', req.user);
  res.json({ ok: true, tourIds: req.user.wishlist });
});
app.post('/api/wishlist', authRequired, (req, res) => {
  const { tourId } = req.body || {};
  if (!pkgById(tourId)) return res.status(400).json({ error: 'Valid tourId is required' });
  req.user.wishlist = [...new Set([...(req.user.wishlist || []), tourId])];
  update('users', req.user);
  res.json({ ok: true, tourIds: req.user.wishlist });
});
app.delete('/api/wishlist/:tourId', authRequired, (req, res) => {
  req.user.wishlist = (req.user.wishlist || []).filter((id) => id !== req.params.tourId);
  update('users', req.user);
  res.json({ ok: true, tourIds: req.user.wishlist });
});
app.get('/api/tours/:id/reviews', (req, res) => {
  const pkg = pkgById(req.params.id);
  if (!pkg) return res.status(404).json({ error: 'Tour not found' });
  const seed = REVIEWS.filter((r) => r.tour === pkg.name)
    .map((r) => ({ name: r.name, place: r.place, rating: r.rating, text: r.text, verified: true, seed: true }));
  const userReviews = filter('reviews', (r) => r.tourId === pkg.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, verified: true, createdAt: r.createdAt }));
  const all = [...userReviews, ...seed];
  res.json({ tourId: pkg.id, count: all.length,
    average: all.length ? +(all.reduce((a, r) => a + r.rating, 0) / all.length).toFixed(1) : null,
    reviews: all });
});
app.post('/api/tours/:id/reviews', authRequired, (req, res) => {
  const pkg = pkgById(req.params.id);
  if (!pkg) return res.status(404).json({ error: 'Tour not found' });
  const rating = Number(req.body?.rating);
  const text = String(req.body?.text || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5 stars' });
  if (text.length < 3 || text.length > 1000) return res.status(400).json({ error: 'Review text must be 3-1000 characters' });
  // Verified-booking only: payment verified OR tour completed, never cancelled.
  const booking = find('bookings', (b) => b.userId === req.user.id && b.tourId === pkg.id
    && b.status !== 'cancelled' && (b.paymentStatus === 'verified' || b.status === 'completed'));
  if (!booking) return res.status(403).json({ error: 'Only travellers with a verified or completed booking for this tour can review it.' });
  let review = find('reviews', (r) => r.userId === req.user.id && r.tourId === pkg.id);
  if (review) {
    review.rating = rating; review.text = text; review.bookingId = booking.id;
    update('reviews', review);
    return res.json({ ok: true, review, updated: true });
  }
  review = insert('reviews', { id: genId('REV'), userId: req.user.id, tourId: pkg.id,
    bookingId: booking.id, name: req.user.name, rating, text, verified: true, createdAt: nowIso() });
  res.status(201).json({ ok: true, review });
});


// ---------- Email queue + reminders ----------
app.get('/api/admin/emails', requireRoles('admin','manager'), (req, res) => {
  res.json({ smtpConfigured: smtpConfigured(), emails: state.emails.slice(-200) });
});
app.post('/api/admin/reminders/run', requireRoles('admin','manager'), async (req, res) => {
  const daysAhead = Number(req.body?.daysAhead ?? 3);
  res.json({ ok: true, ...(await queueReminders(Number.isFinite(daysAhead) ? daysAhead : 3)) });
});


// ---------- Corporate custom tour requests ----------
app.post('/api/corporate-requests', limiters.corporate(), verifyCaptcha, authOptional, async (req, res) => {
  const b = req.body || {};
  const company = String(b.company || '').trim();
  const name = String(b.name || req.user?.name || '').trim();
  const phone = String(b.phone || req.user?.phone || '').trim();
  const email = String(b.email || req.user?.email || '').trim().toLowerCase();
  const people = Number(b.people);
  const message = String(b.message || '').trim();
  if (!company || !name) return res.status(400).json({ error: 'Company and contact name are required' });
  if (!isPhone(phone)) return res.status(400).json({ error: 'Valid phone number is required' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Valid email is required for the quotation' });
  if (!Number.isInteger(people) || people < 2 || people > 1000) return res.status(400).json({ error: 'Group size must be between 2 and 1000 people' });
  if (message.length < 10) return res.status(400).json({ error: 'Please tell us a little about your corporate tour (at least 10 characters)' });
  if (b.date && Number.isNaN(Date.parse(b.date))) return res.status(400).json({ error: 'Invalid preferred date' });
  const request = insert('corporateRequests', {
    id: genId('CORP'), userId: req.user?.id || '', company, name, phone, email, people,
    destination: String(b.destination || '').trim(), date: b.date || '',
    days: Number(b.days) || null, budget: String(b.budget || '').trim(),
    message, status: 'received', lang: b.lang === 'bn' ? 'bn' : 'en', createdAt: nowIso(),
  });
  const emailResult = await queueEmail({ to: email, lang: request.lang, template: 'corporate_received', data: request });
  const adminTo = (process.env.ADMIN_EMAILS || '').split(',')[0]?.trim();
  if (adminTo && adminTo !== email) {
    await queueEmail({ to: adminTo, lang: 'en', template: 'corporate_received', data: request });
  }
  res.status(201).json({ ok: true, request, email: emailResult,
    note: 'Corporate request received. Our team will reply with a custom plan and quotation.' });
});
app.get('/api/admin/corporate-requests', requireRoles('admin','manager','support'), (req, res) => res.json(state.corporateRequests));

// ---------- Admin panel: overview, tours/spots, bookings, users ----------
const sum = (arr, f) => arr.reduce((a, x) => a + (f(x) || 0), 0);
app.get('/api/admin/me', staffRequired, (req, res) => res.json({
  role: req.staffRole, via: req.adminVia,
  user: req.user ? publicUser(req.user) : { name: 'Admin token', email: '', role: 'admin' },
}));
app.get('/api/admin/overview', requireRoles('admin', 'manager'), (req, res) => {
  const active = state.bookings.filter((b) => b.status !== 'cancelled');
  const byStatus = {};
  for (const b of state.bookings) byStatus[b.status] = (byStatus[b.status] || 0) + 1;
  res.json({
    bookings: state.bookings.length, bookingsByStatus: byStatus,
    users: state.users.length,
    tours: PACKAGES.length, toursActive: PACKAGES.map(effectivePkg).filter((p) => p.active).length,
    spots: SPOTS.length, spotsActive: SPOTS.map(effectiveSpot).filter((x) => x.active).length,
    advanceVerified: sum(state.payments.filter((p) => p.status === 'verified'), (p) => p.amount),
    advancePending: sum(state.payments.filter((p) => p.status === 'pending_verification'), (p) => p.amount),
    pendingPayments: state.payments.filter((p) => p.status === 'pending_verification').length,
    cashExpected: sum(active.filter((b) => ['confirmed', 'completed'].includes(b.status)), (b) => b.cashOnDay),
    totalBookedValue: sum(active, (b) => b.total),
    refundsPending: sum(state.bookings.filter((b) => b.refundStatus === 'refund-pending'), (b) => b.refundAmount),
    waitlistWaiting: state.waitlist.filter((w) => w.status === 'waiting').length,
    corporateOpen: state.corporateRequests.filter((c) => c.status === 'received').length,
    recentBookings: [...state.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8),
  });
});
app.get('/api/admin/tours', requireRoles('admin', 'manager'), (req, res) => {
  res.json(PACKAGES.map((p) => {
    const e = effectivePkg(p);
    return { ...e, spotName: spotById(p.spotId)?.name || '', spotActive: effectiveSpot(spotById(p.spotId)).active,
      departures: availability(p) };
  }));
});
app.patch('/api/admin/tours/:id', requireRoles('admin', 'manager'), (req, res) => {
  const base = pkgById(req.params.id);
  if (!base) return res.status(404).json({ error: 'Tour not found' });
  const { price, discount, active, seats, guideId } = req.body || {};
  if (price !== undefined && (!Number.isFinite(+price) || +price < 100 || +price > 1000000)) return res.status(400).json({ error: 'Price must be 100-1000000 BDT' });
  if (discount !== undefined && (!Number.isFinite(+discount) || +discount < 0 || +discount > 90)) return res.status(400).json({ error: 'Discount must be 0-90%' });
  if (seats !== undefined && (!Number.isInteger(+seats) || +seats < 0 || +seats > 500)) return res.status(400).json({ error: 'Seats must be 0-500 per departure' });
  let edit = tourEdit(base.id);
  if (!edit) edit = insert('tourEdits', { id: base.id, active: true });
  if (price !== undefined) edit.price = Math.round(+price);
  if (discount !== undefined) edit.discount = +discount;
  if (active !== undefined) edit.active = Boolean(active);
  if (guideId !== undefined) {
    const guide = guideId ? find('users', (u) => u.id === guideId && u.role === 'guide') : null;
    if (guideId && !guide) return res.status(400).json({ error: 'guideId must be a user with the guide role' });
    edit.guideId = guide?.id || ''; edit.guideName = guide?.name || '';
  }
  update('tourEdits', edit);
  if (seats !== undefined) for (const d of base.departures) setSeats(base.id, d.date, +seats);
  const e = effectivePkg(base);
  res.json({ ok: true, tour: { ...e, spotName: spotById(base.spotId)?.name || '', departures: availability(base) } });
});
app.get('/api/admin/spots', requireRoles('admin', 'manager'), (req, res) => {
  res.json(SPOTS.map((sp) => ({ ...effectiveSpot(sp),
    packages: PACKAGES.filter((p) => p.spotId === sp.id).length })));
});
app.patch('/api/admin/spots/:id', requireRoles('admin', 'manager'), (req, res) => {
  const base = spotById(req.params.id);
  if (!base) return res.status(404).json({ error: 'Spot not found' });
  const { active, rating } = req.body || {};
  if (rating !== undefined && (!Number.isFinite(+rating) || +rating < 0 || +rating > 5)) return res.status(400).json({ error: 'Rating must be 0-5' });
  let edit = spotEdit(base.id);
  if (!edit) edit = insert('spotEdits', { id: base.id, active: true });
  if (active !== undefined) edit.active = Boolean(active);
  if (rating !== undefined) edit.rating = +rating;
  update('spotEdits', edit);
  res.json({ ok: true, spot: effectiveSpot(base) });
});
app.get('/api/admin/bookings', requireRoles('admin', 'manager', 'support'), (req, res) => {
  let list = [...state.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (req.query.status) list = list.filter((b) => b.status === req.query.status);
  if (req.query.q) { const q = String(req.query.q).toLowerCase();
    list = list.filter((b) => (b.id + b.name + b.phone + b.tourName).toLowerCase().includes(q)); }
  res.json(list.map(bookingView));
});
app.patch('/api/admin/bookings/:id', requireRoles('admin', 'manager'), async (req, res) => {
  const booking = find('bookings', (b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  const { status, guideId } = req.body || {};
  if (status === undefined && guideId === undefined) {
    return res.status(400).json({ error: 'Provide status and/or guideId' });
  }
  if (status !== undefined && !['requested', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'status must be requested, confirmed, completed or cancelled' });
  }
  if (guideId !== undefined) {
    const guide = guideId ? find('users', (u) => u.id === guideId && u.role === 'guide') : null;
    if (guideId && !guide) return res.status(400).json({ error: 'guideId must be a user with the guide role' });
    booking.guideId = guide?.id || ''; booking.guideName = guide?.name || '';
  }
  if (status === undefined) { update('bookings', booking); return res.json({ ok: true, booking: bookingView(booking) }); }
  if (booking.status === 'cancelled' && status !== 'cancelled') {
    return res.status(409).json({ error: 'A cancelled booking cannot be reopened; create a new booking.' });
  }
  if (status === 'cancelled' && booking.status !== 'cancelled') {
    const { eligible, refundAmount } = refundFor(booking);
    booking.cancelledAt = nowIso(); booking.refundAmount = refundAmount;
    booking.refundStatus = !eligible ? 'no-refund-inside-5-days'
      : booking.paymentStatus === 'verified' ? 'refund-pending' : 'no-verified-payment-to-refund';
    adjustSeats(booking.tourId, booking.date, booking.people);
    promoteWaitlist(booking.tourId, booking.date);
    await queueEmail({ to: booking.email, lang: booking.lang, template: 'booking_cancelled', data: booking, bookingId: booking.id });
  }
  booking.status = status;
  update('bookings', booking);
  res.json({ ok: true, booking: bookingView(booking) });
});
app.get('/api/admin/users', requireRoles('admin', 'manager'), (req, res) => {
  res.json(state.users.map((u) => ({ ...publicUser(u),
    bookings: state.bookings.filter((b) => b.userId === u.id).length })));
});


// ---------- Staff roles: admin / manager / guide / support ----------
const ALL_ROLES = [...STAFF_ROLES, 'customer'];
app.get('/api/admin/staff', requireRoles('admin', 'manager'), (req, res) => {
  res.json(state.users.filter((u) => STAFF_ROLES.includes(u.role)).map((u) => ({
    ...publicUser(u), invited: u.provider === 'invited',
    assignedBookings: state.bookings.filter((b) => b.guideId === u.id).length,
  })));
});
app.get('/api/admin/guides', requireRoles('admin', 'manager'), (req, res) => {
  res.json(state.users.filter((u) => u.role === 'guide').map(publicUser));
});
// Assign a role by email. Unknown emails become an invited record the person
// claims by signing up with that email (role is kept).
app.post('/api/admin/staff', requireRoles('admin'), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = String(req.body?.role || '');
  if (!isEmail(email)) return res.status(400).json({ error: 'Valid email is required' });
  if (!ALL_ROLES.includes(role)) return res.status(400).json({ error: `role must be one of ${ALL_ROLES.join(', ')}` });
  if (req.user && req.user.email === email && role !== 'admin') {
    return res.status(400).json({ error: 'You cannot remove your own admin role' });
  }
  let user = find('users', (u) => u.email === email);
  if (!user) {
    user = insert('users', { id: genId('USR'), name: String(req.body?.name || email.split('@')[0]).trim(),
      email, phone: '', passwordHash: '', provider: 'invited', role, wishlist: [], createdAt: nowIso() });
    return res.status(201).json({ ok: true, invited: true, user: publicUser(user),
      note: 'Invited. They get this role when they sign up with this email.' });
  }
  user.role = roleForEmail(email) === 'admin' ? 'admin' : role;
  update('users', user);
  res.json({ ok: true, invited: user.provider === 'invited', user: publicUser(user) });
});
app.patch('/api/admin/staff/:id', requireRoles('admin'), (req, res) => {
  const user = find('users', (u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const role = String(req.body?.role || '');
  if (!ALL_ROLES.includes(role)) return res.status(400).json({ error: `role must be one of ${ALL_ROLES.join(', ')}` });
  if (req.user && req.user.id === user.id && role !== 'admin') {
    return res.status(400).json({ error: 'You cannot remove your own admin role' });
  }
  user.role = roleForEmail(user.email) === 'admin' ? 'admin' : role;
  update('users', user);
  res.json({ ok: true, user: publicUser(user) });
});
// Guide view: only tours/bookings assigned to this guide.
app.get('/api/admin/my-tours', requireRoles('guide'), (req, res) => {
  const myTourIds = new Set(state.tourEdits.filter((e) => e.guideId === req.user.id).map((e) => e.id));
  res.json({
    tours: PACKAGES.filter((p) => myTourIds.has(p.id)).map((p) => ({
      ...effectivePkg(p), spotName: spotById(p.spotId)?.name || '', departures: availability(p) })),
    bookings: state.bookings
      .filter((b) => b.guideId === req.user.id || myTourIds.has(b.tourId))
      .sort((a, b) => a.date.localeCompare(b.date)).map(bookingView),
  });
});


// ---------- Offers engine: coupon CRUD + rule config ----------
function couponInput(body, existing = {}) {
  const code = String(body.code ?? existing.code ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return { error: 'Code must be 3-24 letters/numbers' };
  const percent = Number(body.percent ?? existing.percent);
  if (!Number.isFinite(percent) || percent < 1 || percent > 90) return { error: 'Percent must be 1-90' };
  const kind = String(body.kind ?? existing.kind ?? 'coupon');
  if (!OFFER_KINDS.includes(kind)) return { error: `kind must be one of ${OFFER_KINDS.join(', ')}` };
  const num = (v, d) => (v === undefined || v === '' || v === null ? d : Number(v));
  const out = { code, percent, kind,
    label: String(body.label ?? existing.label ?? `${percent}% off`).trim() || `${percent}% off`,
    labelBn: String(body.labelBn ?? existing.labelBn ?? ''),
    active: body.active !== undefined ? Boolean(body.active) : existing.active !== false,
    expiresAt: String(body.expiresAt ?? existing.expiresAt ?? ''),
    usageLimit: num(body.usageLimit, existing.usageLimit || 0),
    minPeople: num(body.minPeople, existing.minPeople || 0),
    minDaysBefore: num(body.minDaysBefore, existing.minDaysBefore || 0),
    maxDiscount: num(body.maxDiscount, existing.maxDiscount || 0) };
  if (out.expiresAt && Number.isNaN(Date.parse(out.expiresAt))) return { error: 'Invalid expiry date' };
  for (const k of ['usageLimit', 'minPeople', 'minDaysBefore', 'maxDiscount']) {
    if (!Number.isFinite(out[k]) || out[k] < 0) return { error: `${k} must be 0 or more (0 = no limit)` };
    out[k] = Math.floor(out[k]);
  }
  return { value: out };
}
app.get('/api/admin/coupons', requireRoles('admin', 'manager'), (req, res) => res.json(state.coupons));
app.post('/api/admin/coupons', requireRoles('admin', 'manager'), (req, res) => {
  const { value, error } = couponInput(req.body || {});
  if (error) return res.status(400).json({ error });
  if (find('coupons', (c) => c.code === value.code)) return res.status(409).json({ error: `Coupon ${value.code} already exists` });
  const coupon = insert('coupons', { id: genId('CPN'), ...value, usedCount: 0, createdAt: nowIso() });
  res.status(201).json({ ok: true, coupon });
});
app.patch('/api/admin/coupons/:id', requireRoles('admin', 'manager'), (req, res) => {
  const coupon = find('coupons', (c) => c.id === req.params.id);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found' });
  const { value, error } = couponInput(req.body || {}, coupon);
  if (error) return res.status(400).json({ error });
  if (value.code !== coupon.code && find('coupons', (c) => c.code === value.code)) {
    return res.status(409).json({ error: `Coupon ${value.code} already exists` });
  }
  Object.assign(coupon, value); update('coupons', coupon);
  res.json({ ok: true, coupon });
});
app.delete('/api/admin/coupons/:id', requireRoles('admin', 'manager'), (req, res) => {
  if (!find('coupons', (c) => c.id === req.params.id)) return res.status(404).json({ error: 'Coupon not found' });
  remove('coupons', req.params.id);
  res.json({ ok: true });
});



// ---------- Mobile push tokens (Expo) ----------
// The app registers its Expo push token here after the user grants
// permission. Sending remote pushes needs an EAS project + Expo push
// service; tokens are stored so booking/reminder pushes can target devices.
app.post('/api/push-tokens', limiters.chat(), authOptional, (req, res) => {
  const token = String(req.body?.token || '').trim();
  const platform = String(req.body?.platform || '').trim();
  if (!/^ExponentPushToken\[[^\]]+\]$/.test(token) && !/^ExpoPushToken\[[^\]]+\]$/.test(token)) {
    return res.status(400).json({ error: 'Valid Expo push token is required' });
  }
  if (!['ios', 'android', 'web'].includes(platform)) {
    return res.status(400).json({ error: 'platform must be ios, android or web' });
  }
  let entry = find('pushTokens', (x) => x.token === token);
  if (entry) {
    entry.userId = req.user?.id || entry.userId || '';
    entry.platform = platform;
    update('pushTokens', entry);
    return res.json({ ok: true, pushToken: entry, updated: true });
  }
  entry = insert('pushTokens', { id: genId('PUSH'), userId: req.user?.id || '', token, platform, createdAt: nowIso() });
  res.status(201).json({ ok: true, pushToken: entry });
});
app.delete('/api/push-tokens', authOptional, (req, res) => {
  const token = String(req.body?.token || '').trim();
  const entry = find('pushTokens', (x) => x.token === token);
  if (!entry) return res.json({ ok: true, removed: false });
  if (entry.userId && req.user && entry.userId !== req.user.id) {
    return res.status(403).json({ error: 'This push token belongs to another account' });
  }
  remove('pushTokens', entry.id);
  res.json({ ok: true, removed: true });
});
app.get('/api/my/push-tokens', authRequired, (req, res) => {
  res.json(filter('pushTokens', (x) => x.userId === req.user.id)
    .map(({ id, platform, createdAt }) => ({ id, platform, createdAt })));
});

// ---------- Live chat: customer widget + support inbox (polling) ----------
const threadView = (t) => { const { guestKey, ...rest } = t; return rest; };
const threadMessages = (id) => filter('chatMessages', (m) => m.threadId === id)
  .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
function addChatMessage(thread, sender, senderName, text) {
  const msg = insert('chatMessages', { id: genId('CHAT'), threadId: thread.id, sender,
    senderName, text, createdAt: nowIso() });
  thread.lastMessage = text.slice(0, 120); thread.lastMessageAt = msg.createdAt;
  if (sender === 'customer') thread.unreadForSupport = (thread.unreadForSupport || 0) + 1;
  else thread.unreadForCustomer = (thread.unreadForCustomer || 0) + 1;
  update('chatThreads', thread);
  return msg;
}
function customerThreadAccess(req, thread) {
  if (!thread) return false;
  if (req.user && thread.userId && thread.userId === req.user.id) return true;
  const key = req.body?.guestKey || req.query?.guestKey || req.headers['x-chat-key'];
  return Boolean(key && thread.guestKey && key === thread.guestKey);
}
app.post('/api/chat/threads', limiters.chat(), authOptional, (req, res) => {
  const name = String(req.body?.name || req.user?.name || '').trim();
  const email = String(req.body?.email || req.user?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || req.user?.phone || '').trim();
  const message = String(req.body?.message || '').trim();
  if (!name) return res.status(400).json({ error: 'Your name is required' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (phone && !isPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });
  if (message.length < 1 || message.length > 2000) return res.status(400).json({ error: 'Message must be 1-2000 characters' });
  let thread = req.user
    ? find('chatThreads', (t) => t.userId === req.user.id && t.status === 'open') : null;
  if (!thread) {
    thread = insert('chatThreads', { id: genId('THR'), userId: req.user?.id || '',
      guestKey: crypto.randomBytes(16).toString('hex'), name, email, phone, status: 'open',
      unreadForSupport: 0, unreadForCustomer: 0, lastMessage: '', lastMessageAt: nowIso(), createdAt: nowIso() });
  }
  addChatMessage(thread, 'customer', name, message);
  res.status(201).json({ ok: true, thread: threadView(thread), guestKey: thread.guestKey,
    messages: threadMessages(thread.id) });
});
app.get('/api/chat/threads/:id/messages', authOptional, (req, res) => {
  const thread = find('chatThreads', (t) => t.id === req.params.id);
  if (!customerThreadAccess(req, thread)) return res.status(403).json({ error: 'Chat access denied' });
  if (!req.query.peek) { thread.unreadForCustomer = 0; update('chatThreads', thread); }
  res.json({ thread: threadView(thread), messages: threadMessages(thread.id) });
});
app.post('/api/chat/threads/:id/messages', limiters.chat(), authOptional, (req, res) => {
  const thread = find('chatThreads', (t) => t.id === req.params.id);
  if (!customerThreadAccess(req, thread)) return res.status(403).json({ error: 'Chat access denied' });
  const text = String(req.body?.text || '').trim();
  if (text.length < 1 || text.length > 2000) return res.status(400).json({ error: 'Message must be 1-2000 characters' });
  if (thread.status === 'closed') thread.status = 'open'; // customer reply reopens
  const message = addChatMessage(thread, 'customer', thread.name, text);
  res.status(201).json({ ok: true, message, thread: threadView(thread) });
});
app.get('/api/admin/chat/threads', requireRoles('admin', 'manager', 'support'), (req, res) => {
  const threads = [...state.chatThreads]
    .sort((a, b) => (b.lastMessageAt || '').localeCompare(a.lastMessageAt || '')).map(threadView);
  res.json({ threads, unread: threads.reduce((a, t) => a + (t.unreadForSupport || 0), 0) });
});
app.get('/api/admin/chat/threads/:id/messages', requireRoles('admin', 'manager', 'support'), (req, res) => {
  const thread = find('chatThreads', (t) => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Thread not found' });
  thread.unreadForSupport = 0; update('chatThreads', thread);
  res.json({ thread: threadView(thread), messages: threadMessages(thread.id) });
});
app.post('/api/admin/chat/threads/:id/messages', requireRoles('admin', 'manager', 'support'), (req, res) => {
  const thread = find('chatThreads', (t) => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Thread not found' });
  const text = String(req.body?.text || '').trim();
  if (text.length < 1 || text.length > 2000) return res.status(400).json({ error: 'Message must be 1-2000 characters' });
  const message = addChatMessage(thread, 'support', req.user?.name || 'WanderLantern Support', text);
  res.status(201).json({ ok: true, message, thread: threadView(thread) });
});
app.patch('/api/admin/chat/threads/:id', requireRoles('admin', 'manager', 'support'), (req, res) => {
  const thread = find('chatThreads', (t) => t.id === req.params.id);
  if (!thread) return res.status(404).json({ error: 'Thread not found' });
  if (!['open', 'closed'].includes(req.body?.status)) return res.status(400).json({ error: 'status must be open or closed' });
  thread.status = req.body.status; update('chatThreads', thread);
  res.json({ ok: true, thread: threadView(thread) });
});


// ---------- Blog / travel tips / packing lists (admin editable) ----------
const slugify = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
function blogInput(body, existing = {}) {
  const title = String(body.title ?? existing.title ?? '').trim();
  if (title.length < 3) return { error: 'Title is required' };
  const kind = String(body.kind ?? existing.kind ?? 'blog');
  if (!['blog', 'tip', 'packing'].includes(kind)) return { error: 'kind must be blog, tip or packing' };
  let bodyArr = body.body ?? existing.body ?? [];
  if (typeof bodyArr === 'string') bodyArr = bodyArr.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  if (!Array.isArray(bodyArr) || bodyArr.length === 0) return { error: 'Body needs at least one paragraph' };
  return { value: { title, titleBn: String(body.titleBn ?? existing.titleBn ?? title),
    cat: String(body.cat ?? existing.cat ?? 'Guide'), kind,
    mins: Math.max(1, Math.min(60, Number(body.mins ?? existing.mins ?? 5) || 5)),
    excerpt: String(body.excerpt ?? existing.excerpt ?? bodyArr[0].slice(0, 160)),
    excerptBn: String(body.excerptBn ?? existing.excerptBn ?? ''),
    body: bodyArr.map(String),
    published: body.published !== undefined ? Boolean(body.published) : existing.published !== false } };
}
app.get('/api/admin/blog', requireRoles('admin', 'manager'), (req, res) => res.json(state.blogPosts));
app.post('/api/admin/blog', requireRoles('admin', 'manager'), (req, res) => {
  const { value, error } = blogInput(req.body || {});
  if (error) return res.status(400).json({ error });
  let id = slugify(req.body?.id || value.title) || genId('POST').toLowerCase();
  if (find('blogPosts', (b) => b.id === id)) id = `${id}-${genId('').slice(1).toLowerCase()}`;
  const post = insert('blogPosts', { id, ...value, createdAt: nowIso() });
  res.status(201).json({ ok: true, post });
});
app.patch('/api/admin/blog/:id', requireRoles('admin', 'manager'), (req, res) => {
  const post = find('blogPosts', (b) => b.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const { value, error } = blogInput(req.body || {}, post);
  if (error) return res.status(400).json({ error });
  Object.assign(post, value); update('blogPosts', post);
  res.json({ ok: true, post });
});
app.delete('/api/admin/blog/:id', requireRoles('admin', 'manager'), (req, res) => {
  if (!find('blogPosts', (b) => b.id === req.params.id)) return res.status(404).json({ error: 'Post not found' });
  remove('blogPosts', req.params.id);
  res.json({ ok: true });
});


// ---------- Analytics + CSV export ----------
function analyticsData() {
  const active = state.bookings.filter((b) => b.status !== 'cancelled');
  const monthOf = (iso) => String(iso || '').slice(0, 7);
  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const byMonth = months.map((month) => {
    const bs = active.filter((b) => monthOf(b.createdAt) === month);
    return { month, bookings: bs.length, people: sum(bs, (b) => b.people),
      revenue: sum(bs, (b) => b.total),
      advanceVerified: sum(state.payments.filter((p) => p.status === 'verified'
        && monthOf(p.verifiedAt || p.createdAt) === month), (p) => p.amount),
      cashExpected: sum(bs.filter((b) => ['confirmed', 'completed'].includes(b.status)), (b) => b.cashOnDay) };
  });
  const spotAgg = {};
  for (const b of active) {
    const spotId = pkgById(b.tourId)?.spotId || 'unknown';
    spotAgg[spotId] = spotAgg[spotId] || { spotId, spotName: spotById(spotId)?.name || spotId, bookings: 0, people: 0, revenue: 0 };
    spotAgg[spotId].bookings += 1; spotAgg[spotId].people += b.people; spotAgg[spotId].revenue += b.total;
  }
  const tourAgg = {};
  for (const b of active) {
    tourAgg[b.tourId] = tourAgg[b.tourId] || { tourId: b.tourId, tourName: b.tourName, bookings: 0, people: 0, revenue: 0 };
    tourAgg[b.tourId].bookings += 1; tourAgg[b.tourId].people += b.people; tourAgg[b.tourId].revenue += b.total;
  }
  return { byMonth,
    bySpot: Object.values(spotAgg).sort((a, b) => b.revenue - a.revenue),
    topTours: Object.values(tourAgg).sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue).slice(0, 10),
    totals: { bookings: active.length, people: sum(active, (b) => b.people),
      revenue: sum(active, (b) => b.total),
      advanceVerified: sum(state.payments.filter((p) => p.status === 'verified'), (p) => p.amount),
      users: state.users.length } };
}
app.get('/api/admin/analytics', requireRoles('admin', 'manager'), (req, res) => res.json(analyticsData()));
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const toCsv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
function sendCsv(res, name, rows) {
  res.setHeader('content-type', 'text/csv; charset=utf-8');
  res.setHeader('content-disposition', `attachment; filename="${name}"`);
  res.send(toCsv(rows));
}
app.get('/api/admin/export/bookings.csv', requireRoles('admin', 'manager'), (req, res) => {
  sendCsv(res, 'wanderlantern-bookings.csv', [
    ['booking_id', 'created_at', 'tour', 'tour_date', 'people', 'customer', 'phone', 'email',
     'coupon', 'total_bdt', 'advance_bdt', 'cash_on_day_bdt', 'status', 'payment_status', 'guide'],
    ...state.bookings.map((b) => [b.id, b.createdAt, b.tourName, b.date, b.people, b.name, b.phone,
      b.email, b.couponCode || '', b.total, b.advance, b.cashOnDay, b.status, b.paymentStatus, b.guideName || '']),
  ]);
});
app.get('/api/admin/export/users.csv', requireRoles('admin', 'manager'), (req, res) => {
  sendCsv(res, 'wanderlantern-users.csv', [
    ['user_id', 'name', 'email', 'phone', 'role', 'provider', 'bookings', 'joined_at'],
    ...state.users.map((u) => [u.id, u.name, u.email, u.phone || '', u.role, u.provider || 'email',
      state.bookings.filter((b) => b.userId === u.id).length, u.createdAt || '']),
  ]);
});
app.get('/api/admin/export/revenue.csv', requireRoles('admin', 'manager'), (req, res) => {
  sendCsv(res, 'wanderlantern-revenue.csv', [
    ['month', 'bookings', 'people', 'revenue_bdt', 'advance_verified_bdt', 'cash_expected_bdt'],
    ...analyticsData().byMonth.map((m) => [m.month, m.bookings, m.people, m.revenue, m.advanceVerified, m.cashExpected]),
  ]);
});


app.get('/api/admin/activity', requireRoles('admin', 'manager'), (req, res) => {
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 200));
  res.json([...state.activityLog].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit));
});
// Full JSON backup (admin only). Password hashes and chat guest keys are
// stripped — a backup file must never become a credential leak.
export function backupSnapshot() {
  const clean = (rows, drop = []) => rows.map((r) => {
    const out = { ...r };
    for (const k of drop) delete out[k];
    return out;
  });
  const data = {
    users: clean(state.users, ['passwordHash']),
    bookings: clean(state.bookings), payments: clean(state.payments),
    waitlist: clean(state.waitlist), reviews: clean(state.reviews),
    corporateRequests: clean(state.corporateRequests), emails: clean(state.emails),
    messages: clean(state.messages), tourEdits: clean(state.tourEdits),
    spotEdits: clean(state.spotEdits), coupons: clean(state.coupons),
    chatThreads: clean(state.chatThreads, ['guestKey']), chatMessages: clean(state.chatMessages),
    blogPosts: clean(state.blogPosts), activityLog: clean(state.activityLog),
  };
  return { service: 'wanderlantern', exportedAt: nowIso(), db: isDbReady() ? 'mongodb' : 'seed-fallback',
    counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), data };
}
app.get('/api/admin/backup', requireRoles('admin'), (req, res) => {
  logActivity(req, 'admin.backup', 'JSON backup downloaded');
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('content-disposition', `attachment; filename="wanderlantern-backup-${nowIso().slice(0, 10)}.json"`);
  res.send(JSON.stringify(backupSnapshot(), null, 2));
});
app.post('/api/messages', limiters.contact(), verifyCaptcha, (req, res) => {
  const { kind, name, phone, email, subject, message, meta } = req.body || {};
  if (!name || !message) return res.status(400).json({ error: 'name and message are required' });
  insert('messages', { id: genId('MSG'), kind: kind || 'contact', name, phone: phone || '', email: email || '', subject: subject || '', message, meta: meta || {}, createdAt: nowIso() });
  res.status(201).json({ ok: true });
});
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
const port = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') {
  setInterval(() => queueReminders(3).catch(() => {}), 6 * 3600 * 1000).unref();
  // Optional auto-backup: BACKUP_INTERVAL_HOURS=24 BACKUP_DIR=./backups writes
  // timestamped JSON snapshots. Note free hosts have ephemeral disks — for
  // real safety also enable MongoDB Atlas backups / download from Admin.
  const backupHours = Number(process.env.BACKUP_INTERVAL_HOURS);
  if (backupHours > 0) {
    const writeBackup = async () => {
      try {
        const fs = await import('node:fs/promises');
        const dir = process.env.BACKUP_DIR || './backups';
        await fs.mkdir(dir, { recursive: true });
        const name = `wanderlantern-backup-${nowIso().replace(/[:.]/g, '-')}.json`;
        await fs.writeFile(`${dir}/${name}`, JSON.stringify(backupSnapshot(), null, 2));
        console.log(`Auto-backup written: ${dir}/${name}`);
      } catch (e) { console.warn('Auto-backup failed:', e.message); }
    };
    setInterval(writeBackup, backupHours * 3600 * 1000).unref();
  }
  app.listen(port, () => console.log(`WanderLantern API on http://localhost:${port}`));
}
export default app;
