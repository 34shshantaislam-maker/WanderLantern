# WanderLantern App — Build & Publish Guide

One Expo codebase builds both Android and iPhone apps.

## 0. Before building
1. Deploy the API + website first (see `../DEPLOY.md`) so the app has a live
   backend and photo images.
2. In `app/.env` set:
   - `EXPO_PUBLIC_API_URL=https://your-api.example.com`
   - `EXPO_PUBLIC_SITE_URL=https://your-website.example.com` (photo art)
   - Optional: `EXPO_PUBLIC_GOOGLE_CLIENT_ID`, `EXPO_PUBLIC_FACEBOOK_APP_ID`
3. Generate icon/splash PNGs: `npm run icons` (needs Python + Pillow).
   Binary images are not stored in git, so run this on the build machine.
4. Create a free Expo account, then link the project (this fills the EAS
   project ID in `app.json`, which remote push notifications need):
   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```

## 1. Test on your phone (free, no store)
```bash
cd app && npm install && npm start
```
Scan the QR code with the Expo Go app (Android/iOS). Note: remote push
notifications do not work in Expo Go on Android — local booking reminders
do. For full push, use a development build:
```bash
eas build --profile development --platform android   # installable APK
eas build --profile development --platform ios       # needs Apple account
```

## 2. Android — Google Play ($25 one-time)
1. Create a Google Play Console account (one-time $25 developer fee).
2. Build the store bundle:
   ```bash
   eas build --profile production --platform android
   ```
3. Upload the `.aab` in Play Console, or `eas submit --platform android`.
4. Fill the listing: name "WanderLantern", short description
   "Book tours easily at best price — 25 Bangladesh spots, 75 packages",
   screenshots (phone), icon, privacy policy URL (website `/privacy`),
   category Travel & Local, contact 01568244774 / 34sh.shantaislam@gmail.com.

## 3. iPhone — App Store ($99/year)
1. Join the Apple Developer Program ($99/year). This is required for any
   App Store release and for push notification credentials.
2. Build + submit:
   ```bash
   eas build --profile production --platform ios
   eas submit --platform ios
   ```
3. In App Store Connect fill the same listing details, screenshots for
   6.7" and 5.5" iPhones, privacy policy URL, and review notes explaining
   the 20% advance + manual payment verification flow.

## 4. Push notifications checklist
- EAS project ID present in `app.json` (`eas init` does this).
- Android: FCM credentials via `eas credentials` (Expo can manage them).
- iOS: APNs key via `eas credentials` (needs Apple Developer account).
- The app registers its Expo push token at `POST /api/push-tokens` after
  the user enables notifications. Local tour reminders work without any
  of the above.

## 5. Version updates
Bump `version` in `app.json` (and `package.json`) for every store release.
`eas.json` production profile auto-increments build numbers.
