# WanderLantern

Book tours easily at best price. Bangladesh local tours — 25 famous spots, 75 packages (Budget / Standard / Luxury), group, private, family, honeymoon and corporate tours.

## Structure
- `web/` — React + Vite website (English + Bangla)
- `server/` — Node.js + Express API (MongoDB-ready, seed fallback)
- `app/` — Android + iPhone app (Expo, Wave 5)
- `shared/` — shared seed data (25 spots, 75 packages, blog)

## Run locally
```bash
# API
cd server && npm install && npm run dev   # http://localhost:4000

# Website (new terminal)
cd web && npm install && npm run dev      # http://localhost:5173
```

## Booking policy
20% advance online (bKash, Nagad, Rocket, card, bank), 80% cash on tour day.
Cancel before 5 days: 50% of advance refunded. Inside 5 days: no refund, no date change.

## Contact
Phone: 01617105850 · Email: 34sh.shantaislam@gmail.com · Dhaka, Bangladesh

## Wave 1 status
Public website complete: homepage, tours with all filters, 25 spot pages, 75 tour pages,
booking request form with 20% advance summary, offers, corporate, blog (6 posts),
about/contact/FAQ/terms/privacy/refund, English + Bangla switcher, wishlist.
Payment gateway, accounts, admin, live chat and mobile app are Wave 2+.

## Artwork
Photorealistic travel photography artwork: wide hero (`web/public/images/hero.webp`) + one image per
spot (`web/public/images/spots/<spot-id>.webp`, 25 images). If an image file is
missing, the site falls back to built-in SVG scenic art automatically.
Note: image files are kept with the deploy bundle; add them when deploying
(Vercel drag-and-drop / git LFS / normal git push from a local clone).
