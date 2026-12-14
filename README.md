# WanderLantern

Book tours easily at best price. Bangladesh local tours — 25 famous spots, 75 packages (Budget / Standard / Luxury), group, private, family, honeymoon and corporate tours.

## Structure
- `web/` — React + Vite website (English + Bangla)
- `server/` — Node.js + Express API (MongoDB-ready, seed/memory fallback)
- `app/` — Android + iPhone app (Expo / React Native, see `app/PUBLISH.md`)
- `shared/` — shared seed data (25 spots, 75 packages, blog)

## Run locally
```bash
# API
cd server && npm install && npm run dev   # http://localhost:4000

# Website (new terminal)
cd web && npm install && npm run dev      # http://localhost:5173

# API tests
cd server && npm test

# Mobile app (new terminal)
cd app && npm install && npm start   # scan QR with Expo Go
```
Copy `server/.env.example` to `server/.env` and `web/.env.example` to `web/.env` to configure.
Without `MONGODB_URI` the API runs on seed data + memory (data resets on restart);
with it, users/bookings/payments/waitlist/reviews/corporate/emails, catalog edits,
coupons, chat threads and blog content persist in MongoDB.

## Booking policy
20% advance online (bKash, Nagad, Rocket, card, bank), 80% cash on tour day.
Cancel 5+ days before tour: 50% of advance refunded. Inside 5 days: no refund, no date change.
Reviews are verified-booking only. Notifications are email only. Custom tours are corporate only.

## Features
- Public website: homepage, tours with all filters, 25 spot pages, 75 tour pages,
  offers, blog + travel tips + packing lists, about/contact/FAQ/terms/privacy/refund,
  English + Bangla switcher, live chat widget.
- Auth: email/password signup, login, logout, profile (scrypt hash + JWT).
  Google/Facebook buttons are config-ready — set `VITE_GOOGLE_CLIENT_ID` /
  `VITE_FACEBOOK_APP_ID` (web) and `GOOGLE_CLIENT_ID` / `FACEBOOK_APP_ID` +
  `FACEBOOK_APP_SECRET` (server). Without keys they show a clear setup-pending
  state; with keys the server verifies provider tokens for real.
- Booking: live seat inventory per tour+date, people/date validation, offer codes,
  20/80 breakdown, booking ID, guest or logged-in.
- Payment: bKash/Nagad/Rocket/card/bank in manual-verification (sandbox) mode —
  customer submits transaction ID, staff verify in the admin panel. Payment is
  never marked paid automatically. Set `BKASH_NUMBER`/`NAGAD_NUMBER`/`ROCKET_NUMBER`/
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
- Admin panel at `/admin`: dashboard (bookings, advance/cash revenue, users, tours),
  tour/spot management (price, discount, seats, live switch — reflected on the
  public site), bookings with status + guide assignment, payment verify/reject,
  users, offers, live chat inbox, blog/tips/packing editor, analytics charts and
  CSV export (bookings/users/revenue).
- Staff roles with server-enforced permissions: `admin` (everything, incl. staff
  assignment), `manager` (operations + content + analytics), `guide` (only assigned
  tours/bookings), `support` (live chat + bookings read-only). Assign roles by email
  in Admin → Staff; invited staff claim the role when they sign up with that email.
  Access: staff account, an `ADMIN_EMAILS` admin account, or the `ADMIN_TOKEN`
  (entered on the `/admin` page, kept in session storage only).
- Offers engine: coupon / seasonal / early-bird / group / referral codes with
  expiry, usage limits, min people, min advance days and max-discount caps,
  editable in Admin → Offers. Seed codes: WANDER10, SEASON15, EARLYBIRD, GROUP6, REFER.
- Live chat: site-wide widget for guests and logged-in customers, support inbox
  in the admin panel with unread counts and history (polling).
- SEO: per-page title/meta/Open Graph/Twitter/canonical + EN/BN hreflang
  (Bangla = same URL with `?lang=bn`), JSON-LD (Organization/WebSite,
  TouristTrip + Product/Offer, TouristAttraction, FAQPage, BlogPosting,
  BreadcrumbList), dynamic `GET /sitemap.xml` + `/robots.txt` on the API and
  a static fallback in `web/public/`. `npm run build` also prerenders static
  HTML shells with meta + JSON-LD + noscript content for all 124 public URLs
  into `web/dist/` (see `web/scripts/prerender.mjs`). Set `VITE_SITE_URL`
  (web) / `SITE_URL` (server) to the real origin after the domain connects.
- Security: helmet-style headers (CSP, nosniff, frame deny, HSTS on HTTPS),
  CORS locked to `CLIENT_ORIGIN`, per-route rate limits (auth/OTP/booking/
  payment/chat/contact/corporate/lookup, env-tunable `RATE_LIMIT_*`, 429 JSON),
  HTML/control-char sanitization of user text, honeypot field on public forms,
  Turnstile/hCaptcha verification when `TURNSTILE_SECRET_KEY`/`HCAPTCHA_SECRET_KEY`
  (server) + `VITE_TURNSTILE_SITE_KEY`/`VITE_HCAPTCHA_SITE_KEY` (web) are set
  (until then honeypot + rate limits apply — no captcha is claimed), fraud
  checks (duplicate active booking per phone+tour+date, duplicate payment
  transaction ID), phone-OTP endpoints returning an honest 501 until an SMS
  provider (`OTP_PROVIDER`/`OTP_API_KEY`) is connected, an activity log
  (Admin → Activity & backup) and admin-only JSON backup download plus
  `cd server && ADMIN_TOKEN=... npm run backup` and optional auto-backup
  (`BACKUP_INTERVAL_HOURS`/`BACKUP_DIR`; free-host disks are ephemeral, so
  also enable MongoDB Atlas backups).
- Performance: route-level code splitting (admin/auth/account/static/chat
  load on demand), a separate long-cached vendor chunk, lazy/async images
  with dimensions (hero + gallery eager with high fetch priority), fonts via
  preconnect + `display=swap`, gzip compression and cache headers on the API
  (public catalog cached 60s, account/admin `no-store`).
- Analytics: bookings/revenue by month and spot, top tours, CSV export.
  Google Analytics is config-ready: set `VITE_GA_ID` in `web/.env` — no tracking
  script loads until then.

## Deploy
See [DEPLOY.md](DEPLOY.md) — Vercel (web) + Render/Railway (API) + MongoDB
Atlas free tier, env checklist, domain DNS and the image-bundle note.
Config files: `web/vercel.json`, `render.yaml`, `railway.json`, `nixpacks.toml`.

## Contact
Phone: 01568244774 · Email: 34sh.shantaislam@gmail.com · Dhaka, Bangladesh

## Artwork
Photorealistic travel photography artwork: wide hero (`web/public/images/hero.webp`) + one image per
spot (`web/public/images/spots/<spot-id>.webp`, 25 images). If an image file is
missing, the site falls back to built-in SVG scenic art automatically.
Note: image files are kept with the deploy bundle; add them when deploying
(Vercel drag-and-drop / git LFS / normal git push from a local clone).

## Mobile app
Expo app in `app/` sharing this API: home, destinations, tour search/filters,
spot/tour details with weather, email auth (Google/Facebook config-ready),
booking with 20% advance + manual-verification payment, my bookings, cancel
policy, waitlist, account-synced wishlist, verified reviews, live chat,
offers, blog/tips/packing, EN/Bangla, push notifications (local reminders +
Expo push token registration at `POST /api/push-tokens`) and offline catalog /
saved bookings. Photo art tries the deployed website/GitHub first
(`EXPO_PUBLIC_IMAGE_BASE_URL` / `EXPO_PUBLIC_SITE_URL`), then falls back to
26 photos embedded in `app/assets/images/`, so cards show photos offline too.
Build/publish steps and store fees: `app/PUBLISH.md`.

## Live preview on GitHub Pages

Pushing to `main` runs `.github/workflows/deploy-pages.yml`, which builds the
website with the `/WanderLantern/` base path and deploys it to GitHub Pages:
https://34shshantaislam-maker.github.io/WanderLantern/

One-time setup in the repository: **Settings → Pages → Build and deployment →
Source: GitHub Actions**.

GitHub Pages is static hosting only. Browsing, search, destinations, tours and
blog work from the built-in catalog; login, booking, payment, live chat and
admin need the API server deployed separately (see `DEPLOY.md`) and
`VITE_API_URL` pointed at it. The 26 photos are embedded as base64 WebP data
URIs in `web/src/images/` (one lazy-loaded chunk per photo), so they display
on GitHub Pages too even though binary image files are not in this repository.
