import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { SPOTS, PACKAGES, BLOG, REVIEWS, OFFERS, spotById, pkgById } from '../../shared/data.js';
import * as models from './models.js';
import { state, insert, update, find, filter, genId, nowIso, setDbReady, isDbReady, loadFromMongo, seatsLeft, adjustSeats, availability } from './store.js';
import { COUPONS, couponCheck, priceBooking } from './pricing.js';
import { hashPassword, verifyPassword, signToken, revokeToken, publicUser, roleForEmail, authRequired, authOptional, adminRequired, isEmail, isPhone } from './auth.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '200kb' }));

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
      setDbReady({ users: models.User, bookings: models.Booking, messages: models.Message, payments: models.Payment });
      await loadFromMongo();
      console.log('MongoDB connected');
    })
    .catch((e) => console.warn('MongoDB unavailable, using seed/memory fallback:', e.message));
}

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'wanderlantern-api', db: isDbReady() ? 'mongodb' : 'seed-fallback', spots: SPOTS.length, packages: PACKAGES.length }));
app.get('/api/spots', (req, res) => res.json(SPOTS));
app.get('/api/spots/:id', (req, res) => { const s = spotById(req.params.id); return s ? res.json({ ...s, packages: PACKAGES.filter(p => p.spotId === s.id) }) : res.status(404).json({ error: 'Spot not found' }); });
app.get('/api/tours', (req, res) => {
  let list = PACKAGES.map(p => ({ ...p, spot: spotById(p.spotId) }));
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
app.get('/api/tours/:id', (req, res) => { const p = pkgById(req.params.id); return p ? res.json({ ...p, departures: availability(p), spot: spotById(p.spotId) }) : res.status(404).json({ error: 'Tour not found' }); });
app.get('/api/tours/:id/availability', (req, res) => { const p = pkgById(req.params.id); return p ? res.json({ tourId: p.id, departures: availability(p) }) : res.status(404).json({ error: 'Tour not found' }); });
app.post('/api/coupons/validate', (req, res) => {
  const { code, tourId, date, people } = req.body || {};
  const pkg = pkgById(tourId);
  if (!pkg || !date || !people) return res.status(400).json({ error: 'code, tourId, date and people are required' });
  const check = couponCheck(code, { date, people: +people });
  if (!check.ok) return res.status(400).json({ error: check.error });
  res.json({ ok: true, code: check.code, percent: check.percent, label: check.label, ...priceBooking(pkg, +people, check.percent) });
});
app.get('/api/blog', (req, res) => res.json(BLOG));
app.get('/api/blog/:id', (req, res) => { const b = BLOG.find(x => x.id === req.params.id); return b ? res.json(b) : res.status(404).json({ error: 'Post not found' }); });
app.get('/api/reviews', (req, res) => res.json(REVIEWS));
app.get('/api/offers', (req, res) => res.json(OFFERS));

// ---------- Auth: email + password, Google/Facebook config-ready ----------
app.get('/api/auth/providers', (req, res) => res.json({
  email: true,
  google: Boolean(process.env.GOOGLE_CLIENT_ID),
  facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
}));
app.post('/api/auth/signup', (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name?.trim() || !isEmail(email)) return res.status(400).json({ error: 'Valid name and email are required' });
  if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  if (phone && !isPhone(phone)) return res.status(400).json({ error: 'Invalid phone number' });
  const cleanEmail = email.trim().toLowerCase();
  if (find('users', (u) => u.email === cleanEmail)) return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
  const user = insert('users', {
    id: genId('USR'), name: name.trim(), email: cleanEmail, phone: phone?.trim() || '',
    passwordHash: hashPassword(password), provider: 'email', role: roleForEmail(cleanEmail),
    wishlist: [], createdAt: nowIso(),
  });
  res.status(201).json({ ok: true, token: signToken(user), user: publicUser(user) });
});
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = find('users', (u) => u.email === String(email || '').trim().toLowerCase());
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  user.role = roleForEmail(user.email) === 'admin' ? 'admin' : user.role;
  update('users', user);
  res.json({ ok: true, token: signToken(user), user: publicUser(user) });
});
app.post('/api/auth/logout', authRequired, (req, res) => { revokeToken(req.tokenPayload); res.json({ ok: true }); });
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
app.post('/api/auth/oauth/:provider', async (req, res) => {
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

app.post('/api/bookings', authOptional, (req, res) => {
  const { tourId, date, couponCode } = req.body || {};
  const people = Number(req.body?.people);
  const name = (req.body?.name || req.user?.name || '').trim();
  const phone = (req.body?.phone || req.user?.phone || '').trim();
  const email = (req.body?.email || req.user?.email || '').trim().toLowerCase();
  const pkg = pkgById(tourId);
  if (!pkg) return res.status(400).json({ error: 'Valid tourId is required' });
  if (!name || !isPhone(phone)) return res.status(400).json({ error: 'Valid name and phone number are required' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (!Number.isInteger(people) || people < 1 || people > 40) return res.status(400).json({ error: 'People must be between 1 and 40' });
  const dep = pkg.departures.find(d => d.date === date);
  if (!dep) return res.status(400).json({ error: 'Invalid departure date' });
  const left = seatsLeft(tourId, date) ?? dep.seatsLeft;
  if (people > left) return res.status(409).json({ error: left === 0 ? 'This date is fully booked. Join the waitlist.' : `Only ${left} seats left on this date`, seatsLeft: left, waitlistAvailable: true });
  const coupon = couponCheck(couponCode, { date, people });
  if (!coupon.ok) return res.status(400).json({ error: coupon.error });
  const price = priceBooking(pkg, people, coupon.percent);
  const booking = insert('bookings', {
    id: genId('WL'), userId: req.user?.id || '', tourId, tourName: pkg.name, date, people,
    name, phone, email, ...price, couponCode: coupon.code || '',
    status: 'requested', paymentStatus: 'unpaid', createdAt: nowIso(),
  });
  const seatsLeftAfter = adjustSeats(tourId, date, -people);
  res.status(201).json({ ok: true, booking, seatsLeft: seatsLeftAfter,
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
app.post('/api/bookings/:id/payments', authOptional, (req, res) => {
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
app.get('/api/admin/payments', adminRequired, (req, res) => {
  const list = req.query.status ? filter('payments', (p) => p.status === req.query.status) : state.payments;
  res.json(list);
});
app.patch('/api/admin/payments/:id', adminRequired, (req, res) => {
  const payment = find('payments', (p) => p.id === req.params.id);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  const { status, note } = req.body || {};
  if (!['verified', 'failed'].includes(status)) return res.status(400).json({ error: 'status must be verified or failed' });
  payment.status = status;
  payment.verifiedBy = req.adminVia === 'token' ? 'admin-token' : req.user.email;
  payment.verifiedAt = nowIso();
  if (note) payment.note = note;
  update('payments', payment);
  const booking = find('bookings', (b) => b.id === payment.bookingId);
  if (booking) {
    booking.paymentStatus = status;
    if (status === 'verified' && booking.status === 'requested') booking.status = 'confirmed';
    update('bookings', booking);
  }
  res.json({ ok: true, payment, booking });
});

app.post('/api/messages', (req, res) => {
  const { kind, name, phone, email, subject, message, meta } = req.body || {};
  if (!name || !message) return res.status(400).json({ error: 'name and message are required' });
  insert('messages', { id: genId('MSG'), kind: kind || 'contact', name, phone: phone || '', email: email || '', subject: subject || '', message, meta: meta || {}, createdAt: nowIso() });
  res.status(201).json({ ok: true });
});
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
const port = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'test') app.listen(port, () => console.log(`WanderLantern API on http://localhost:${port}`));
export default app;
