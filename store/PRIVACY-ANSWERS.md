# Privacy questionnaires: suggested answers

Both stores ask what data the app collects. These answers match how Farecheck works today: no accounts, no ads, no analytics, saved places only on the phone, and optional anonymous price reports (only if `reportsApi` is set in `js/config.js`; otherwise reports never leave the phone and you can drop the "price reports" rows). **If you add analytics, ads, crash reporting or accounts later, update these answers.**

## Apple: App Store Connect → App Privacy

**Do you or your third-party partners collect data from this app?** Yes. Location and the trip points are sent to the map service (Google or OpenStreetMap services) to find addresses and routes.

| Data type | Collected | Used for | Linked to the user's identity? | Used for tracking? |
|---|---|---|---|---|
| Location → Precise Location | Yes | App Functionality | No | No |
| Other Data → Other Data Types (price reports: the fare a ride app showed, trip length; safety and comfort stars) | Yes | App Functionality, Analytics | No | No |

Everything else (contact info, identifiers, usage data, diagnostics, purchases and so on): **Not collected**.

Notes:
- Saved and recent places stay on the device and aren't sent off it, so they don't count as "collected" under Apple's definition.
- The app has no App Tracking Transparency prompt because it doesn't track.

## Google Play: Play Console → App content → Data safety

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | Yes |
| Is all of the user data collected by your app encrypted in transit? | Yes (all requests use HTTPS) |
| Do you provide a way for users to request that their data is deleted? | Not needed: no data is stored on your side. Explain this in the policy (already done). |

Data types:

| Category → type | Collected | Shared | Processed ephemerally? | Required or optional | Purposes |
|---|---|---|---|---|---|
| Location → Precise location | Yes | No* | Yes | Optional (after the user taps "My location"; then each time the app opens, until they turn it off) | App functionality |
| Location → Approximate location | Yes | No* | Yes | Optional | App functionality |
| App activity → Other user-generated content (price reports, safety and comfort stars) | Yes | No | No | Optional (only if the user sends one) | App functionality, Analytics |

\* Google treats sending data to a service provider that processes it on your behalf (the map service) as not "sharing".

## Google Play: other App content forms

| Form | Answer |
|---|---|
| Ads | No ads |
| App access | All functionality is available without special access (no login) |
| Content rating | Fill in the questionnaire: no violence, no user-generated content, no gambling. Result: Everyone / PEGI 3 |
| Target audience | 18+ (simplest; avoids the Families policy) |
| News app | No |
| Government app | No |
| Financial features | None |
| Health | None |

## Apple: other App Store Connect questions

| Question | Answer |
|---|---|
| Export compliance (encryption) | Already answered in the app (`ITSAppUsesNonExemptEncryption = NO`). It only uses standard HTTPS. |
| Content rights: does the app contain third-party content? | Yes. Map data from Google or OpenStreetMap, used under their terms with attribution shown on the map. |
| Age rating questionnaire | "None" for every item → 4+ |
| Sign-in required for review | No |
