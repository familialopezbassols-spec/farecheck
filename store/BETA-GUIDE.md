# Beta: letting family and friends try Farecheck first

A beta is an unfinished version that a small group uses for a few weeks. They tell you what breaks and which prices are wrong, and you fix it before everyone can download it.

## Who needs to do what

An adult must own the store accounts. Google needs the owner to be 18 or older. Apple needs the legal age of an adult, or a parent or guardian who enrols.

1. **Google Play:** create the account at https://play.google.com/console ($25 once, plus an identity check).
2. **Apple:** join at https://developer.apple.com/programs/enroll/ (about $99 a year).
3. **Privacy policy:** fill in the name, contact email and date in `store/privacy-policy.html`.
4. **App ID:** `com.farecheck.app` can't be changed after the first upload. Decide before then.

## Android

- **Internal test:** up to 100 people by email. Usually ready within minutes, but a first test link can take a few hours.
- **Closed test:** a new personal account needs 12 testers who stay in for 14 days in a row before the app can go public. Start this straight away.
- Upload the signed `.aab` (see `RELEASE-GUIDE.md`, part 3).

## iPhone

- **TestFlight:** up to 10,000 people with a public link. Apple reviews the first version before the link works.
- The app has to be built on a Mac with Xcode, or by a cloud build service, and needs the Apple account first.

## A four-week plan

| Week | What to do |
|---|---|
| 1 | 12 or more Android testers and a few iPhone testers install it. Everyone makes one search. |
| 2 | Testers use "Get the real prices" on real trips and send screenshots of wrong estimates. |
| 3 | Fix the prices and problems. Send a new version. |
| 4 | Testers check the fixes. Then ask Google for public release and send Apple the final version. |

## Message for testers

> Hi! I'm making Farecheck, a free app that compares taxi and ride prices. Can you test it for me? Install it, search one real trip, tap "Get the real prices" and tell me: 1) what was confusing, 2) which price was wrong (send a screenshot), 3) what phone you have. Please keep it installed for at least 14 days. Thank you!
