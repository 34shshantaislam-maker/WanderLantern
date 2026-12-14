# WanderLantern

Book tours easily at best price. Bangladesh local tours — 25 famous spots, 75 packages (Budget / Standard / Luxury), group, private, family, honeymoon and corporate tours.

## Structure
- `web/` — React + Vite website (English + Bangla)
- `server/` — Node.js + Express API (MongoDB-ready, seed/memory fallback)
- `app/` — Android + iPhone app (Expo, Wave 5)
- `shared/` — shared seed data (25 spots, 75 packages, blog)

## Run locally
```bash
# API
cd server && npm install && npm run dev   # http://localhost:4000

# Website (new terminal)
cd web && npm install && npm run dev      # http://localhost:5173

# API tests (auth, booking, payment, cancel, waitlist, review, wishlist, corporate, email)
cd server && npm test
```
Copy `server/.env.example` to `server/.env` and `web/.env.example` to `web/.env` to configure.
Without `MONGODB_URI` the API runs on seed data + memory (data resets on restart);
with it, users/bookings/payments/waitlist/reviews/corporate/emails persist in MongoDB.

## Booking policy
20% advance online (bKash, Nagad, Rocket, card, bank), 80% cash on tour day.
Cancel 5+ days before tour: 50% of advance refunded. Inside 5 days: no refund, no date change.
Reviews are verified-booking only. Notifications are email only. Custom tours are corporate only.

## Wave 2 status (booking + account + payment)
- Auth: email/password signup, login, logout, profile (scrypt hash + JWT).
  Google/Facebook buttons are config-ready — set `VITE_GOOGLE_CLIENT_ID` /
  `VITE_FACEBOOK_APP_ID` (web) and `GOOGLE_CLIENT_ID` / `FACEBOOK_APP_ID` +
  `FACEBOOK_APP_SECRET` (server). Without keys they show a clear setup-pending
  state; with keys the server verifies provider tokens for real.
- Booking: live seat inventory per tour+date, people/date validation, coupon
  codes (WANDER10, SEASON15, EARLYBIRD, GROUP6, REFER), 20/80 breakdown,
  booking ID, guest or logged-in.
- Payment: bKash/Nagad/Rocket/card/bank in manual-verification (sandbox) mode —
  customer submits transaction ID, admin verifies via `x-admin-token`
  (`ADMIN_TOKEN`) or an `ADMIN_EMAILS` admin account. Payment is never marked
  paid automatically. Set `BKASH_NUMBER`/`NAGAD_NUMBER`/`ROCKET_NUMBER`/
  `BANK_DETAILS` to show send-to details. A real gateway needs a merchant
  account (e.g. bKash merchant / SSLCommerz) — set `PAYMENT_GATEWAY` when connected.
- My bookings + guest lookup (booking ID + phone), cancel with policy refund
  calculation, seats restored, waitlist join + promotion when a seat opens.
- Wishlist: guest local save, account-synced when logged in.
- Verified reviews: only users with a verified-payment or completed booking
  for that tour can review (one review per user per tour, editable).
- Email: confirmation/payment/cancel/reminder/waitlist/corporate templates in
  EN + BN with a queue. Without SMTP, emails stay honestly `queued` (never
  fake-sent). To send real email: set `SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/
  SMTP_FROM` and `npm install nodemailer` in `server/`. Reminders run every
  6 hours and via `POST /api/admin/reminders/run`.
- Corporate custom tour request form with confirmation ID + email queue.
- Admin panel UI, live chat, offers engine and mobile app are Wave 3+.

## Contact
Phone: 01617105850 · Email: 34sh.shantaislam@gmail.com · Dhaka, Bangladesh

## Wave 1 status
Public website complete: homepage, tours with all filters, 25 spot pages, 75 tour pages,
offers, blog (6 posts), about/contact/FAQ/terms/privacy/refund, English + Bangla switcher.

## Artwork
Photorealistic travel photography artwork: wide hero (`web/public/images/hero.webp`) + one image per
spot (`web/public/images/spots/<spot-id>.webp`, 25 images). If an image file is
missing, the site falls back to built-in SVG scenic art automatically.
Note: image files are kept with the deploy bundle; add them when deploying
(Vercel drag-and-drop / git LFS / normal git push from a local clone).
