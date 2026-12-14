# WanderLantern App

Android + iPhone app (Expo / React Native, one codebase) sharing the same API
as the website: home, tours, booking, payment, account, wishlist, live chat,
push notifications and offline tour info. English + Bangla.

## Run locally
```bash
cd app
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL for your setup
npm start              # scan the QR with Expo Go, or press a / i / w
```
API URL cheat sheet: Android emulator `http://10.0.2.2:4000`, iOS simulator
`http://localhost:4000`, real phone `http://<your-pc-lan-ip>:4000`,
production `https://your-api.example.com`.

## Photos
Photo art lives with the website bundle (binary files are not in git). Set
`EXPO_PUBLIC_SITE_URL` to the deployed website origin and the app loads
`/images/spots/<spot>.webp` from there. Without it, the app shows built-in
scenic gradient artwork — nothing breaks.

## Offline
The catalog (25 spots / 75 packages) is bundled as seed data and refreshed
from the API when online, then cached. Saved tours and bookings stay viewable
offline with an offline banner.

## Icons
`assets/*.svg` are the source artwork. Regenerate PNG icon/splash locally:
```bash
npm run icons   # python3 + Pillow
```

## Screens
Tabs: Home, Tours, Wishlist, Bookings, Account. Detail screens: spot, tour,
booking, payment, review, auth, live chat, offers, blog, article,
tips/packing, notifications.

## Publish
See `PUBLISH.md` — EAS builds, Google Play ($25 one-time), Apple Developer
($99/year), push credential checklist.
