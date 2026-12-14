# WanderLantern — Deployment Guide (zero budget)

Stack: **Vercel** (website, free) + **Render or Railway** (API, free) +
**MongoDB Atlas** (database, free M0). Domain `wanderlantern.com` is optional
at first — both hosts give a free subdomain. Nothing here spends money;
the only paid items later are the domain (~$10-15/year) and app-store fees.

> Order matters: database → API → website → connect them with env vars →
> domain. Total time: about 45-60 minutes the first time.

## 0. Accounts you must create (all free)
1. GitHub (already have — this repo)
2. MongoDB Atlas — https://www.mongodb.com/atlas
3. Render — https://render.com **or** Railway — https://railway.app
4. Vercel — https://vercel.com
5. Later/optional: domain registrar, Google Cloud (Google login),
   Meta for Developers (Facebook login), Cloudflare (Turnstile captcha),
   an SMTP provider (email), a payment merchant (bKash/SSLCommerz).

## 1. Database — MongoDB Atlas (free M0)
1. Create a free **M0** cluster (region: Mumbai/Singapore is closest to BD).
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → allow `0.0.0.0/0` (Render/Railway free IPs change;
   the database password is the protection — keep it secret).
4. **Connect → Drivers** → copy the connection string. It looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/wanderlantern`
   (add `/wanderlantern` before any `?`). This is your `MONGODB_URI`.
5. Turn on Atlas **backup** snapshots if your tier offers them, and also
   download JSON backups from Admin → Activity & backup regularly.

Without `MONGODB_URI` the API still runs on seed + memory, but bookings
reset on every restart — do not launch like that.

## 2. API — Render (recommended) or Railway

### Render
1. **New → Blueprint** → connect this GitHub repo. Render reads
   `render.yaml` at the repo root and creates `wanderlantern-api`.
2. Fill the prompted env vars (table below). At minimum: `MONGODB_URI`,
   `JWT_SECRET` (long random string), `ADMIN_TOKEN` (long random string),
   `ADMIN_EMAILS` (your email — that account becomes admin).
3. Deploy. Check `https://<your-api>.onrender.com/api/health` returns
   `{"ok":true,...,"db":"mongodb","spots":25,"packages":75}`.
4. Free-plan note: the API sleeps after ~15 min idle; the first request
   after sleep takes ~30-60s. The website still shows tours meanwhile
   (seed data), only live actions wait.

### Railway (alternative)
1. **New Project → Deploy from GitHub repo**. Keep the **root directory at
   the repo root** (the API imports `shared/`); `railway.json` +
   `nixpacks.toml` already set build/start/healthcheck.
2. Add the same env vars in **Variables**, deploy, check `/api/health`.

## 3. Website — Vercel
1. **Add New → Project** → import this repo.
2. **Root Directory: `web`**. Framework preset: Vite (auto-detected).
   `web/vercel.json` already sets build command, output, SPA rewrites,
   cache + security headers.
3. Enable **"Include source files outside of the Root Directory"** if
   Vercel asks (the site imports `shared/data.js`).
4. Env vars (table below): at minimum `VITE_API_URL` = your API URL from
   step 2 (no trailing slash), `VITE_SITE_URL` = your site URL.
5. Deploy. Open the site, switch EN/বাংলা, open a tour, and confirm
   `/sitemap.xml` and a tour page title look right.

### Images (important)
The 26 spot/hero photos live in `web/public/images/` in the local deploy
bundle but are **not in the GitHub snapshot** (binary files). A GitHub-only
Vercel deploy therefore shows the built-in SVG scenic art fallback — the
site works, but without photos. To ship photos, pick one:
- Deploy the local bundle: `cd web && npm run build`, then drag the `dist`
  folder into Vercel (or `npx vercel deploy --prod` from `web/`), or
- Push the images with normal git / Git LFS from a local clone, then
  redeploy from GitHub.
Keep the full-size masters safe either way.

## 4. Connect the two (CORS)
On the API host set `CLIENT_ORIGIN` to your exact website origin(s),
comma-separated, e.g.
`https://wanderlantern.com,https://www.wanderlantern.com,https://<project>.vercel.app`
and redeploy the API. If login/booking fails in the browser with a CORS
error, this value is wrong. `TRUST_PROXY=1` is already set for correct
client IPs behind the host proxy (rate limits depend on it).

## 5. Domain — wanderlantern.com (when ready)
1. Check availability and buy at any registrar (Cloudflare Registrar /
   Namecheap / Porkbun). It appeared unregistered when last checked —
   confirm at the registrar before paying.
2. Vercel project → **Settings → Domains** → add `wanderlantern.com` and
   `www.wanderlantern.com`. Vercel shows the exact DNS records; typically:
   - `A` record `@` → `76.76.21.21`
   - `CNAME` record `www` → `cname.vercel-dns.com`
   Use the values Vercel displays for your project (they can differ).
3. After DNS verifies (minutes to a few hours), update env vars:
   `VITE_SITE_URL=https://wanderlantern.com` (Vercel, then redeploy),
   `SITE_URL=https://wanderlantern.com` and `CLIENT_ORIGIN` (API).
   Canonical/OG/sitemap URLs then use the real domain everywhere.
4. Optional: point `api.wanderlantern.com` (CNAME) at Render/Railway and
   set `VITE_API_URL=https://api.wanderlantern.com`.

## 6. Environment variables (complete checklist)

### API (Render/Railway) — from `server/.env.example`
| Variable | Required | What it is |
|---|---|---|
| `PORT` | host sets it | API port (hosts inject this; local default 4000) |
| `NODE_ENV` | yes | `production` |
| `MONGODB_URI` | yes | Atlas connection string (step 1) |
| `CLIENT_ORIGIN` | yes | Comma-separated website origins allowed by CORS |
| `SITE_URL` | yes | Public site origin for sitemap/robots URLs |
| `JWT_SECRET` | yes | Long random secret signing login tokens |
| `ADMIN_TOKEN` | yes | Long random token for admin panel token mode |
| `ADMIN_EMAILS` | yes | Comma-separated emails that get the admin role |
| `TRUST_PROXY` | yes | `1` behind Render/Railway |
| `BKASH_NUMBER` / `NAGAD_NUMBER` / `ROCKET_NUMBER` | for payments | Numbers customers send the 20% advance to |
| `BANK_DETAILS` | optional | Bank transfer details shown at payment |
| `PAYMENT_GATEWAY` | later | Set when a real gateway merchant account is connected; until then manual verification |
| `GOOGLE_CLIENT_ID` | optional | Enables Google login (pair with web var) |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | optional | Enables Facebook login |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | optional | Real email sending (also `npm install nodemailer` in `server/`); without it emails stay honestly queued |
| `TURNSTILE_SECRET_KEY` or `HCAPTCHA_SECRET_KEY` | optional | Captcha verification (free keys; pair with web site key) |
| `OTP_PROVIDER` / `OTP_API_KEY` | later | SMS provider for phone OTP login; empty = honest 501 pending |
| `RATE_LIMIT_*_MAX` / `_WINDOW_MS` | optional | Tune rate limits (AUTH, OTP, BOOKING, PAYMENT, CHAT, CONTACT, CORPORATE, LOOKUP) |
| `BACKUP_INTERVAL_HOURS` / `BACKUP_DIR` | optional | Auto JSON backups (disk is ephemeral on free hosts — also download from Admin) |

### Website (Vercel) — from `web/.env.example`
| Variable | Required | What it is |
|---|---|---|
| `VITE_API_URL` | yes | API base URL, no trailing slash |
| `VITE_SITE_URL` | yes | Public site origin for canonical/OG URLs |
| `VITE_GOOGLE_CLIENT_ID` | optional | Google login button |
| `VITE_FACEBOOK_APP_ID` | optional | Facebook login button |
| `VITE_GA_ID` | optional | Google Analytics measurement ID (`G-...`); empty = no tracking |
| `VITE_TURNSTILE_SITE_KEY` or `VITE_HCAPTCHA_SITE_KEY` | optional | Captcha widget (pair with server secret) |

Never commit real values — `.env` files are gitignored; set values only in
the host dashboards.

## 7. After deploy — smoke test (10 minutes)
1. `GET /api/health` on the API → `db:"mongodb"`, 25 spots, 75 packages.
2. Website home/tours/tour page load; EN ↔ বাংলা switch works (`?lang=bn`).
3. Sign up with your `ADMIN_EMAILS` email → you get the admin role.
4. Book a tour as a guest → booking ID → submit a test transaction ID →
   Admin → Payments → verify → booking confirmed.
5. Admin → Activity & backup → activity rows exist; download a backup JSON.
6. `/sitemap.xml` lists 124 URLs; submit it in Google Search Console
   (free) after the domain is connected.

## 8. Updating later
Push to GitHub `main` → Vercel and Render/Railway auto-deploy. If only
env vars changed, redeploy/restart the affected service. Keep downloading
backups before big changes.
