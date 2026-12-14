// WanderLantern API test — run with: npm test (in server/)
// Spawns the API on a test port with in-memory data and exercises
// auth, booking, payment, cancel, waitlist, review, wishlist, corporate, email,
// admin panel, staff roles, offers, live chat, blog content, analytics, CSV.
import { spawn } from 'node:child_process';

const PORT = 4010;
const BASE = `http://localhost:${PORT}`;
const server = spawn('node', ['src/index.js'], {
  env: { ...process.env, PORT: String(PORT), ADMIN_TOKEN: 'test-admin', JWT_SECRET: 'test-secret',
    CLIENT_ORIGIN: 'http://localhost:5173', RATE_LIMIT_OTP_MAX: '3' },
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


  // ---------- Admin panel + staff roles ----------
  const A = { 'x-admin-token': 'test-admin' };
  check('admin overview needs staff 403', (await call('GET', '/api/admin/overview'))[0] === 403);
  check('customer blocked from admin 403', (await call('GET', '/api/admin/overview', undefined, H))[0] === 403);
  const [, overview] = await call('GET', '/api/admin/overview', undefined, A);
  check('admin overview counts', overview.tours === 75 && overview.spots === 25 && overview.users >= 2);
  const [, priceEdit] = await call('PATCH', '/api/admin/tours/sajek-budget', { price: 4321, seats: 9 }, A);
  check('admin tour price edit', priceEdit.tour.price === 4321);
  const [, publicTour] = await call('GET', '/api/tours/sajek-budget');
  check('price+seats reflected in public API', publicTour.price === 4321 && publicTour.departures[0].seatsLeft === 9);
  await call('PATCH', '/api/admin/tours/sajek-budget', { active: false }, A);
  check('hidden tour 404 publicly', (await call('GET', '/api/tours/sajek-budget'))[0] === 404);
  check('hidden tour excluded from list', (await call('GET', '/api/tours'))[1].length === 74);
  await call('PATCH', '/api/admin/tours/sajek-budget', { active: true }, A);
  check('admin bookings list', (await call('GET', '/api/admin/bookings', undefined, A))[1].length >= 2);
  check('admin users list no hashes', (await call('GET', '/api/admin/users', undefined, A))[1]
    .every((u) => !('passwordHash' in u)));

  const [, invite] = await call('POST', '/api/admin/staff',
    { email: 'guide@wl.test', name: 'Guide G', role: 'guide' }, A);
  check('staff invite by email', invite.invited === true && invite.user.role === 'guide');
  await call('POST', '/api/admin/staff', { email: 'support@wl.test', role: 'support' }, A);
  await call('POST', '/api/admin/staff', { email: 'manager@wl.test', role: 'manager' }, A);
  const [, guideUser] = await call('POST', '/api/auth/signup',
    { name: 'Guide G', email: 'guide@wl.test', password: 'password123' });
  check('invited guide claims role on signup', guideUser.user.role === 'guide');
  const HG = { authorization: `Bearer ${guideUser.token}` };
  const [, supportUser] = await call('POST', '/api/auth/signup',
    { name: 'Support S', email: 'support@wl.test', password: 'password123' });
  const HS = { authorization: `Bearer ${supportUser.token}` };
  const [, managerUser] = await call('POST', '/api/auth/signup',
    { name: 'Manager M', email: 'manager@wl.test', password: 'password123' });
  const HM = { authorization: `Bearer ${managerUser.token}` };
  check('support reads bookings', (await call('GET', '/api/admin/bookings', undefined, HS))[0] === 200);
  check('support blocked from overview', (await call('GET', '/api/admin/overview', undefined, HS))[0] === 403);
  check('support cannot change booking', (await call('PATCH',
    `/api/admin/bookings/${guest.booking.id}`, { status: 'confirmed' }, HS))[0] === 403);
  check('manager sees overview', (await call('GET', '/api/admin/overview', undefined, HM))[0] === 200);
  check('manager cannot assign staff', (await call('POST', '/api/admin/staff',
    { email: 'x@wl.test', role: 'guide' }, HM))[0] === 403);
  check('guide blocked from overview', (await call('GET', '/api/admin/overview', undefined, HG))[0] === 403);
  const [, assigned] = await call('PATCH', `/api/admin/bookings/${guest.booking.id}`,
    { guideId: guideUser.user.id }, A);
  check('guide assigned to booking', assigned.booking.guideName === 'Guide G');
  const [, myTours] = await call('GET', '/api/admin/my-tours', undefined, HG);
  check('guide sees assigned booking only', myTours.bookings.length === 1
    && myTours.bookings[0].id === guest.booking.id);

  // ---------- Offers engine ----------
  const [, cox] = await call('GET', '/api/tours/coxs-bazar-standard');
  const coxDate = cox.departures[cox.departures.length - 1].date;
  check('seed offers listed', (await call('GET', '/api/offers'))[1].some((o) => o.code === 'WANDER10'));
  const [sCoupon, created] = await call('POST', '/api/admin/coupons',
    { code: 'TEST20', percent: 20, kind: 'seasonal', maxDiscount: 500, usageLimit: 1 }, A);
  check('coupon create', sCoupon === 201 && created.coupon.code === 'TEST20');
  const [, capped] = await call('POST', '/api/coupons/validate',
    { code: 'TEST20', tourId: 'coxs-bazar-standard', date: coxDate, people: 4 });
  check('coupon max discount cap', capped.couponDiscount === 500);
  const [sOfferBook, offerBook] = await call('POST', '/api/bookings',
    { tourId: 'coxs-bazar-standard', date: coxDate, people: 1, name: 'Offer O',
      phone: '01712345678', couponCode: 'TEST20' });
  check('booking applies offer + cap', sOfferBook === 201 && offerBook.booking.couponDiscount === 500);
  check('usage limit enforced', (await call('POST', '/api/coupons/validate',
    { code: 'TEST20', tourId: 'coxs-bazar-standard', date: coxDate, people: 1 }))[0] === 400);
  await call('POST', '/api/admin/coupons', { code: 'OLD10', percent: 10, expiresAt: '2020-01-01' }, A);
  check('expired coupon rejected', (await call('POST', '/api/coupons/validate',
    { code: 'OLD10', tourId: 'coxs-bazar-standard', date: coxDate, people: 1 }))[0] === 400);
  const [, early] = await call('POST', '/api/admin/coupons',
    { code: 'EARLY99', percent: 9, kind: 'early-bird', minDaysBefore: 999 }, A);
  check('early-bird advance-days rule', (await call('POST', '/api/coupons/validate',
    { code: 'EARLY99', tourId: 'coxs-bazar-standard', date: coxDate, people: 1 }))[0] === 400);
  await call('PATCH', `/api/admin/coupons/${early.coupon.id}`, { active: false, minDaysBefore: 0 }, A);
  check('inactive coupon rejected', (await call('POST', '/api/coupons/validate',
    { code: 'EARLY99', tourId: 'coxs-bazar-standard', date: coxDate, people: 1 }))[0] === 400);
  check('coupon delete', (await call('DELETE', `/api/admin/coupons/${created.coupon.id}`, undefined, A))[0] === 200);

  // ---------- Live chat ----------
  const [sChat, chat] = await call('POST', '/api/chat/threads',
    { name: 'Guest G', email: 'guest@wl.test', message: 'Is Sajek available?' });
  check('guest chat thread created', sChat === 201 && chat.thread.unreadForSupport === 1);
  check('chat wrong guest key 403', (await call('GET',
    `/api/chat/threads/${chat.thread.id}/messages?guestKey=wrong`))[0] === 403);
  const [, inbox] = await call('GET', '/api/admin/chat/threads', undefined, HS);
  check('support inbox unread count', inbox.unread === 1);
  const [, conv] = await call('GET', `/api/admin/chat/threads/${chat.thread.id}/messages`, undefined, HS);
  check('support reads history', conv.messages.length === 1 && conv.messages[0].sender === 'customer');
  await call('POST', `/api/admin/chat/threads/${chat.thread.id}/messages`,
    { text: 'Yes, seats are open!' }, HS);
  const [, customerView] = await call('GET',
    `/api/chat/threads/${chat.thread.id}/messages?guestKey=${chat.guestKey}&peek=1`);
  check('customer sees reply + unread', customerView.messages.length === 2
    && customerView.thread.unreadForCustomer === 1);
  check('guide blocked from inbox', (await call('GET', '/api/admin/chat/threads', undefined, HG))[0] === 403);

  // ---------- Blog / tips / packing ----------
  check('blog seed 6 posts', (await call('GET', '/api/blog'))[1].length === 6);
  const [, content] = await call('GET', '/api/content');
  check('tips + packing seeded', content.some((c) => c.kind === 'tip')
    && content.some((c) => c.kind === 'packing'));
  const [sPost, newPost] = await call('POST', '/api/admin/blog',
    { title: 'Winter Test Guide', titleBn: 'শীতের গাইড', kind: 'tip', body: 'Para one.\n\nPara two.' }, HM);
  check('manager creates content', sPost === 201 && newPost.post.body.length === 2);
  check('new content public', (await call('GET', `/api/blog/${newPost.post.id}`))[1].title === 'Winter Test Guide');
  await call('PATCH', `/api/admin/blog/${newPost.post.id}`, { published: false }, A);
  check('unpublished post hidden', (await call('GET', `/api/blog/${newPost.post.id}`))[0] === 404);
  check('content delete', (await call('DELETE', `/api/admin/blog/${newPost.post.id}`, undefined, A))[0] === 200);
  check('support blocked from content admin', (await call('GET', '/api/admin/blog', undefined, HS))[0] === 403);

  // ---------- Analytics + CSV ----------
  const [, analytics] = await call('GET', '/api/admin/analytics', undefined, A);
  check('analytics totals + months', analytics.totals.bookings >= 2 && analytics.byMonth.length === 12
    && analytics.bySpot.length >= 1 && analytics.topTours.length >= 1);
  const csvRes = await fetch(`${BASE}/api/admin/export/bookings.csv`, { headers: A });
  const csvText = await csvRes.text();
  check('bookings CSV export', csvRes.status === 200 && csvText.includes('booking_id')
    && csvText.includes(guest.booking.id));
  const usersCsv = await (await fetch(`${BASE}/api/admin/export/users.csv`, { headers: A })).text();
  check('users CSV export', usersCsv.includes('guide@wl.test') && !usersCsv.includes('passwordHash'));
  const revenueCsv = await (await fetch(`${BASE}/api/admin/export/revenue.csv`, { headers: A })).text();
  check('revenue CSV export', revenueCsv.split('\n').length >= 13 && revenueCsv.includes('advance_verified_bdt'));
  check('CSV needs staff', (await fetch(`${BASE}/api/admin/export/bookings.csv`)).status === 403);

  // ---------- SEO: sitemap + robots ----------
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  const sitemap = await sitemapRes.text();
  check('sitemap 124 URLs with hreflang', sitemapRes.status === 200
    && (sitemap.match(/<loc>/g) || []).length === 124
    && sitemap.includes('hreflang="bn"') && sitemap.includes('/tour/sajek-luxury')
    && sitemap.includes('/spot/coxs-bazar') && sitemap.includes('/blog/sajek-guide'));
  const robots = await (await fetch(`${BASE}/robots.txt`)).text();
  check('robots points to sitemap, hides admin', robots.includes('/sitemap.xml')
    && robots.includes('Disallow: /admin'));

  // ---------- Security headers, CORS, cache, gzip ----------
  const healthRes = await fetch(`${BASE}/api/health`, { headers: { origin: 'http://localhost:5173' } });
  check('security headers present, no x-powered-by',
    healthRes.headers.get('x-content-type-options') === 'nosniff'
    && healthRes.headers.get('x-frame-options') === 'DENY'
    && (healthRes.headers.get('content-security-policy') || '').includes("default-src 'none'")
    && !healthRes.headers.get('x-powered-by'));
  check('CORS allows configured origin',
    healthRes.headers.get('access-control-allow-origin') === 'http://localhost:5173');
  const evilRes = await fetch(`${BASE}/api/health`, { headers: { origin: 'https://evil.example' } });
  check('CORS blocks unknown origin', !evilRes.headers.get('access-control-allow-origin'));
  check('private API responses no-store', healthRes.headers.get('cache-control') === 'no-store');
  const catalogRes = await fetch(`${BASE}/api/spots`);
  check('public catalog cached briefly',
    (catalogRes.headers.get('cache-control') || '').includes('public, max-age=60'));
  const gzipRes = await fetch(`${BASE}/api/tours`, { headers: { 'accept-encoding': 'gzip' } });
  check('gzip compression on catalog', gzipRes.headers.get('content-encoding') === 'gzip');
  await gzipRes.text();

  // ---------- OTP pending + rate limit ----------
  const [sOtp, otp] = await call('POST', '/api/auth/otp/request', { phone: '01712345678' });
  check('OTP honest setup-pending 501', sOtp === 501 && otp.setupPending === true);
  await call('POST', '/api/auth/otp/request', { phone: '01712345678' });
  await call('POST', '/api/auth/otp/request', { phone: '01712345678' });
  const [sRate, rate] = await call('POST', '/api/auth/otp/request', { phone: '01712345678' });
  check('rate limit 429 JSON', sRate === 429 && rate.retryAfterSeconds >= 1);
  const [, providers2] = await call('GET', '/api/auth/providers');
  check('captcha/otp honest off state', providers2.captcha === false && providers2.otp === false);

  // ---------- Honeypot + sanitization ----------
  check('honeypot rejects bots', (await call('POST', '/api/messages',
    { name: 'Bot', message: 'spam', website_url: 'http://spam.example' }))[0] === 400);
  const [, cleanUser] = await call('POST', '/api/auth/signup',
    { name: '<b>Clean</b><script>alert(1)</script> Name', email: 'clean@wl.test', password: 'password123' });
  check('user text sanitized of HTML', cleanUser.user.name === 'Clean alert(1) Name');

  // ---------- Fraud checks ----------
  const [sDupBook, dupBook] = await call('POST', '/api/bookings',
    { tourId: 'sajek-standard', date: tour.departures[0].date, people: 1, name: 'Guest', phone: '+8801912345678' });
  check('duplicate active booking 409', sDupBook === 409 && dupBook.duplicate === true);
  const [sDupTxn, dupTxn] = await call('POST', `/api/bookings/${guest.booking.id}/payments`,
    { method: 'nagad', transactionId: 'txn123456', phone: '01912345678' });
  check('duplicate transaction ID 409', sDupTxn === 409 && dupTxn.duplicate === true);

  // ---------- Activity log + backup ----------
  check('activity log needs staff', (await call('GET', '/api/admin/activity'))[0] === 403);
  check('support blocked from activity log', (await call('GET', '/api/admin/activity', undefined, HS))[0] === 403);
  const [, activity] = await call('GET', '/api/admin/activity', undefined, A);
  check('activity log records key events', Array.isArray(activity)
    && activity.some((x) => x.action === 'payment.verified')
    && activity.some((x) => x.action === 'booking.cancel')
    && activity.some((x) => x.action === 'auth.signup'));
  check('backup needs admin', (await fetch(`${BASE}/api/admin/backup`)).status === 403);
  check('manager cannot download backup',
    (await fetch(`${BASE}/api/admin/backup`, { headers: HM })).status === 403);
  const backupRes = await fetch(`${BASE}/api/admin/backup`, { headers: A });
  const backupText = await backupRes.text();
  const backup = JSON.parse(backupText);
  check('admin backup JSON with counts, no secrets', backupRes.status === 200
    && backup.counts.bookings >= 2 && backup.counts.blogPosts === 11
    && !backupText.includes('passwordHash') && !backupText.includes('guestKey'));


  // ---------- Mobile push tokens ----------
  const [sPushBad] = await call('POST', '/api/push-tokens', { token: 'bad', platform: 'android' }, H);
  check('push token validates format', sPushBad === 400);
  const [sPush, push] = await call('POST', '/api/push-tokens',
    { token: 'ExponentPushToken[test-device]', platform: 'android' }, H);
  check('push token registers', (sPush === 201 || sPush === 200) && push.pushToken.platform === 'android');
  const [, myPush] = await call('GET', '/api/my/push-tokens', undefined, H);
  check('my push tokens listed without token value',
    Array.isArray(myPush) && myPush.length >= 1 && !JSON.stringify(myPush).includes('test-device'));
  const [, pushDel] = await call('DELETE', '/api/push-tokens', { token: 'ExponentPushToken[test-device]' }, H);
  check('push token removed', pushDel.removed === true);

  // Logout revokes token
  await call('POST', '/api/auth/logout', {}, H);
  check('logout revokes token', (await call('GET', '/api/auth/me', undefined, H))[0] === 401);
} finally {
  server.kill();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
