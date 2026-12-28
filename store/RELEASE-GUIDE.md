# How to publish Farecheck

Step by step, for someone who has never published an app. The iOS and Android projects are already set up in `ios/` and `android/`. You build them, sign them with your own accounts, and upload.

**Time needed:** about half a day for the first submission per store. **Cost:** Apple $99 a year, Google $25 once. The app itself is free to download.

---

## 0. Before you submit (don't skip)

These decide whether the app gets approved and whether it's honest to users.

- [ ] **Replace the sample ride prices** in `js/providers.js` and `js/regions.js`. Every product marked `rates: 'sample'` shows an "Estimate" tag in the app. Real users shouldn't see made-up prices. If you can't get real numbers for a company yet, remove that product rather than ship a guess.
- [ ] **Turn on Google Maps:** put a key in `js/config.js` (see README, "Google Maps"). The free OpenStreetMap services the app uses without a key don't allow use by a public app. With Google, also add these to the key's allowed referrers so it works inside the app: `capacitor://localhost/*` (iOS) and `https://localhost/*` (Android).
- [ ] **Update the 2027 prices.** Madrid and Barcelona taxi and metro prices change on 1 January 2027 (Madrid's airport flat fare already switches to €34 by itself). Edit `js/providers.js`.
- [ ] **Host the privacy policy.** Fill in the yellow blanks in `store/privacy-policy.html` (date, your name, email) and put it online. GitHub Pages, Netlify or your own site all work. You'll paste its address into both stores.
- [ ] **Have a support contact:** an email address or simple web page.
- [ ] **Pick the app ID.** `com.farecheck.app` is a placeholder and can't be changed after the first upload. Use something you own, like `com.yourname.farecheck`. Change it in `capacitor.config.json`, then in Xcode (Bundle Identifier) and in `android/app/build.gradle` (`applicationId` only; leave `namespace` as it is).
- [ ] **Remake the screenshots** with the real map: `npm run build`, then `node scripts/make-screenshots.js` (see `store/LISTING.md`).

## 1. Set up your computer

You need a **Mac** for iOS. Android can be built on Mac, Windows or Linux.

1. Install **Node.js 24 or newer**: https://nodejs.org
2. **For iOS:** install **Xcode** from the Mac App Store, open it once, and accept the licence.
3. **For Android:** install **Android Studio**: https://developer.android.com/studio. Open it once and let it download the SDK.
4. In a terminal, in the `taxi-compare` folder:
   ```
   npm install
   npm run sync
   ```
   `npm run sync` copies the app into both native projects. **Run it again every time you change the app's files.**

## 2. iPhone: App Store

### Accounts
1. Join the **Apple Developer Program** with your Apple ID: https://developer.apple.com/programs/enroll/ ($99 a year). Approval can take a day or two, longer for companies.
2. In **App Store Connect** (https://appstoreconnect.apple.com) → Apps → **+** → New App:
   - Platform: iOS. Name: your app name (see `store/LISTING.md`). Primary language: English (U.K.) or Spanish.
   - Bundle ID: the one you chose in step 0. Register it first under Certificates, IDs & Profiles → Identifiers if it isn't listed.
   - SKU: anything, e.g. `farecheck-1`.

### Build and upload
1. `npm run ios`. This syncs and opens the project in Xcode.
2. In Xcode, click **App** in the left sidebar → **Signing & Capabilities** → tick "Automatically manage signing" → choose your **Team**.
3. **General** tab: check the Bundle Identifier, Version `1.0`, Build `1`.
4. **Try it first:** pick an iPhone simulator at the top and press ▶. Search a trip, tap "Use my location" (Simulator menu → Features → Location to fake one), and tap through the ways to travel.
5. At the top, set the device to **Any iOS Device (arm64)**. Then **Product → Archive**.
6. When the Organizer window opens: **Distribute App → App Store Connect → Upload**. Keep the defaults.
7. After about 15 minutes, the build appears in App Store Connect under the app's **TestFlight** tab. Install TestFlight on your iPhone and test it there.

### Fill in the listing and submit
1. App Store Connect → your app → the version page:
   - Screenshots: drag in `store/screenshots/iphone-6.9/*.png`.
   - Promotional text, description, keywords, support URL: from `store/LISTING.md`.
   - Build: choose the one you uploaded.
2. **App Privacy:** answer as in `store/PRIVACY-ANSWERS.md` and add the privacy policy URL.
3. **Pricing and Availability:** Price **Free**. Choose countries; starting with Spain and Portugal makes sense.
4. **App Review Information:** no sign-in needed. Paste this into **Notes**:
   > Farecheck compares estimated prices for a trip across taxis, ride apps, public transport, bike and walking. No account is needed. To test: type "Puerta del Sol" as pickup and "Bernabéu" as destination (city: Madrid). The ride buttons open each company's own app or website. Farecheck isn't affiliated with these companies and only links to them. Location is used only when the user taps the location button.
5. **Add for Review → Submit.** Review usually takes 1–2 days. If Apple rejects something, they explain why, and you fix it and resubmit.

## 3. Android: Google Play

### Account
1. Create a **Google Play Console** account: https://play.google.com/console ($25 once). Google verifies your identity, which can take a few days.
2. **New personal accounts must run a closed test before they can publish:** at least **12 testers** opted in for **14 days in a row**. Start this as early as possible: friends and family with Android phones are enough. (Organisation accounts skip this.)

### Build
1. `npm run android`. This syncs and opens the project in Android Studio. Let Gradle finish syncing (bottom status bar).
2. **Try it:** pick an emulator or a plugged-in phone and press ▶ Run.
3. Before the first release, change the app ID in `android/app/build.gradle` if you haven't yet (step 0).
4. **Build → Generate Signed App Bundle or APK → Android App Bundle → Create new key store.** Save the key store file and passwords somewhere safe and **back them up**. If you lose them, you can't easily update the app.
5. Choose **release**. The file appears at `android/app/release/app-release.aab`.
6. For every later update, raise `versionCode` (1 → 2 → 3…) and `versionName` in `android/app/build.gradle`.

### Listing and release
1. Play Console → **Create app**: name, default language, App, **Free**.
2. **Store presence → Main store listing:** short and full description from `store/LISTING.md`, icon `store/graphics/play-icon-512.png`, feature graphic `store/graphics/play-feature-graphic-1024x500.png`, phone screenshots from `store/screenshots/android/`.
3. **App content:** privacy policy URL, ads (none), data safety, content rating, target audience. Answers are in `store/PRIVACY-ANSWERS.md`.
4. **Testing → Closed testing → Create track:** upload the `.aab`, add your testers' emails, and send them the opt-in link. Wait 14 days with at least 12 testers.
5. Then **Production → Create new release:** upload the same or a newer `.aab` and **Send for review**. Review usually takes a few days.

## 4. After launch

- Every change: edit the files, `npm run sync`, raise the version numbers, build and upload again.
- Keep fares current: taxi and transport prices change every January.
- **Earning money while the app is free:** join Uber's affiliate programme. The "Open Uber" link can carry your Uber `client_id` (set `uberClientId` in `js/config.js`). Check Uber's affiliate instructions for the exact tracking they need, and adjust the link in `js/providers.js` if it differs. Approach Bolt, Cabify and FREENOW about referral or partner deals. Those deals can also give you live prices (see README, "Live prices").
