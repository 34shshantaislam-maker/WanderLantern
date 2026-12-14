// WanderLantern Wave 2 API test — run with: npm test (in server/)
// Spawns the API on a test port with in-memory data and exercises
// auth, booking, payment, cancel, waitlist, review, wishlist, corporate, email.
import { spawn } from 'node:child_process';

const PORT = 4010;
const BASE = `http://localhost:${PORT}`;
const server = spawn('node', ['src/index.js'], {
  env: { ...process.env, PORT: String(PORT), ADMIN_TOKEN: 'test-admin', JWT_SECRET: 'test-secret' },
  stdio: 'ignore',
});
let pass = 0; let fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name} ${extra}`); }
};
async function call(method, path, body, headers = {}) {
  const r = await fetch(BASE + path, {
    method, headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return [r.status, await r.json().catch(() => ({}))];
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  for (let i = 0; i < 50; i += 1) {
    try { const [s] = await call('GET', '/api/health'); if (s === 200) break; } catch { /* retry */ }
    await wait(200);
  }
  const [, health] = await call('GET', '/api/health');
  check('health 25 spots 75 packages', health.spots === 25 && health.packages === 75);

  // Auth
  const [sSignup, signup] = await call('POST', '/api/auth/signup',
    { name: 'Test User', email: 'test@wl.test', phone: '01712345678', password: 'password123' });
  check('signup 201 + token', sSignup === 201 && Boolean(signup.token));
  const H = { authorization: `Bearer ${signup.token}` };
  check('duplicate email 409', (await call('POST', '/api/auth/signup',
    { name: 'Dup', email: 'test@wl.test', password: 'password123' }))[0] === 409);
  check('short password 400', (await call('POST', '/api/auth/signup',
    { name: 'S', email: 's@wl.test', password: 'short' }))[0] === 400);
  check('wrong password 401', (await call('POST', '/api/auth/login',
    { email: 'test@wl.test', password: 'wrong-password' }))[0] === 401);
  const [, me] = await call('GET', '/api/auth/me', undefined, H);
  check('me returns own profile, no hash', me.user.email === 'test@wl.test' && !('passwordHash' in me.user));
  check('me without token 401', (await call('GET', '/api/auth/me'))[0] === 401);
  const [, providers] = await call('GET', '/api/auth/providers');
  check('oauth providers honest state', providers.email === true && providers.google === false);
  check('oauth google setup-pending 501', (await call('POST', '/api/auth/oauth/google', { credential: 'x' }))[0] === 501);

  // Booking + coupon + seats
  const [, tour] = await call('GET', '/api/tours/sajek-standard');
  const dep = tour.departures[tour.departures.length - 1];
  const [, coupon] = await call('POST', '/api/coupons/validate',
    { code: 'WANDER10', tourId: 'sajek-standard', date: dep.date, people: 2 });
  check('coupon WANDER10 math', coupon.percent === 10 && coupon.advance === Math.round(coupon.total * 0.2));
  check('coupon GROUP6 rejects 2 people', (await call('POST', '/api/coupons/validate',
    { code: 'GROUP6', tourId: 'sajek-standard', date: dep.date, people: 2 }))[0] === 400);
  const [sBook, booked] = await call('POST', '/api/bookings',
    { tourId: 'sajek-standard', date: dep.date, people: dep.seatsLeft, couponCode: 'WANDER10', lang: 'en' }, H);
  const booking = booked.booking;
  check('booking 201 with ID + 20/80', sBook === 201 && booking.id.startsWith('WL-')
    && booking.advance + booking.cashOnDay === booking.total);
  check('booking linked to user', booking.userId === signup.user.id);
  check('seats decremented to 0', booked.seatsLeft === 0);
  check('confirmation email queued (no SMTP)', booked.email?.status === 'queued');
  check('overbook 409', (await call('POST', '/api/bookings',
    { tourId: 'sajek-standard', date: dep.date, people: 1, name: 'X Y', phone: '01712345678' }))[0] === 409);

  // Waitlist (date is full)
  const [sWait, waitlisted] = await call('POST', '/api/waitlist',
    { tourId: 'sajek-standard', date: dep.date, people: 2, name: 'Wait W', phone: '01812345678', email: 'w@wl.test' });
  check('waitlist join when full', sWait === 201 && waitlisted.waitlist.status === 'waiting');

  // Payment manual verification
  const [, methods] = await call('GET', '/api/payments/methods');
  check('payment methods manual mode', methods.mode === 'manual-verification' && methods.methods.length === 5);
  check('payment without txn 400', (await call('POST', `/api/bookings/${booking.id}/payments`,
    { method: 'bkash' }, H))[0] === 400);
  const [sPay, paid] = await call('POST', `/api/bookings/${booking.id}/payments`,
    { method: 'bkash', transactionId: 'TXN123456', payerNumber: '01712345678' }, H);
  check('payment pending verification, amount=advance',
    sPay === 201 && paid.payment.status === 'pending_verification' && paid.payment.amount === booking.advance);
  check('booking not auto-confirmed', paid.booking.status === 'requested');
  check('admin list needs token', (await call('GET', '/api/admin/payments'))[0] === 403);

  // Review blocked before verification, allowed after
  check('review before verified 403', (await call('POST', '/api/tours/sajek-standard/reviews',
    { rating: 5, text: 'Great!' }, H))[0] === 403);
  const [, verified] = await call('PATCH', `/api/admin/payments/${paid.payment.id}`,
    { status: 'verified' }, { 'x-admin-token': 'test-admin' });
  check('admin verify confirms booking', verified.booking.status === 'confirmed'
    && verified.booking.paymentStatus === 'verified');
  const [sReview, review] = await call('POST', '/api/tours/sajek-standard/reviews',
    { rating: 5, text: 'Sea of clouds was unreal!' }, H);
  check('verified review 201', sReview === 201 && review.review.verified === true);
  const [, review2] = await call('POST', '/api/tours/sajek-standard/reviews',
    { rating: 4, text: 'Updated review text.' }, H);
  check('duplicate review updates', review2.updated === true && review2.review.rating === 4);

  // Wishlist sync
  await call('POST', '/api/wishlist', { tourId: 'sajek-standard' }, H);
  const [, wish] = await call('GET', '/api/wishlist', undefined, H);
  check('wishlist saved to account', wish.tourIds.includes('sajek-standard'));
  const [, wish2] = await call('DELETE', '/api/wishlist/sajek-standard', undefined, H);
  check('wishlist remove', !wish2.tourIds.includes('sajek-standard'));

  // My bookings ownership + cancel policy + waitlist promotion
  const [, other] = await call('POST', '/api/auth/signup',
    { name: 'Other', email: 'other@wl.test', password: 'password123' });
  const H2 = { authorization: `Bearer ${other.token}` };
  const [, otherMine] = await call('GET', '/api/my/bookings', undefined, H2);
  check('other user sees no bookings', otherMine.length === 0);
  check('other user cannot cancel 403', (await call('POST', `/api/bookings/${booking.id}/cancel`, {}, H2))[0] === 403);
  const [sCancel, cancelled] = await call('POST', `/api/bookings/${booking.id}/cancel`, {}, H);
  check('cancel refund 50% advance (>=5 days)', sCancel === 200
    && cancelled.refundAmount === Math.round(booking.advance * 0.5)
    && cancelled.refundStatus === 'refund-pending');
  check('seats restored on cancel', cancelled.seatsLeft === dep.seatsLeft);
  check('waitlist promoted on cancel', cancelled.waitlistPromoted === 1);

  // Guest booking + lookup
  const [, guest] = await call('POST', '/api/bookings',
    { tourId: 'sajek-standard', date: tour.departures[0].date, people: 1, name: 'Guest', phone: '01912345678', email: 'guest@wl.test' });
  check('guest lookup ok', (await call('POST', '/api/bookings/lookup',
    { id: guest.booking.id, phone: '01912345678' }))[0] === 200);
  check('guest lookup wrong phone 404', (await call('POST', '/api/bookings/lookup',
    { id: guest.booking.id, phone: '01000000000' }))[0] === 404);

  // Corporate + email queue + reminders
  const [sCorp, corp] = await call('POST', '/api/corporate-requests', {
    company: 'Acme Ltd', name: 'HR', phone: '01712345678', email: 'hr@acme.test',
    people: 40, destination: 'Sajek', message: 'Annual team outing for forty people.',
  });
  check('corporate request ID + email queued', sCorp === 201
    && corp.request.id.startsWith('CORP-') && corp.email.status === 'queued');
  check('corporate validation 400', (await call('POST', '/api/corporate-requests',
    { company: 'X', name: 'Y', phone: '01712345678', email: 'bad', people: 5, message: 'hello there team' }))[0] === 400);
  const [, reminders] = await call('POST', '/api/admin/reminders/run',
    { daysAhead: 60 }, { 'x-admin-token': 'test-admin' });
  check('reminder job queues due bookings', reminders.due >= 1);
  const [, reminders2] = await call('POST', '/api/admin/reminders/run',
    { daysAhead: 60 }, { 'x-admin-token': 'test-admin' });
  check('reminder job no duplicates', reminders2.due === 0);
  const [, emails] = await call('GET', '/api/admin/emails', undefined, { 'x-admin-token': 'test-admin' });
  check('email queue visible, none fake-sent', emails.smtpConfigured === false
    && emails.emails.length >= 4 && emails.emails.every((e) => e.status !== 'sent'));

  // Logout revokes token
  await call('POST', '/api/auth/logout', {}, H);
  check('logout revokes token', (await call('GET', '/api/auth/me', undefined, H))[0] === 401);
} finally {
  server.kill();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
