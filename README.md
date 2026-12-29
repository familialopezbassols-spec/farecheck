# Farecheck: compare ride prices

A web app that compares ride prices for one trip across Uber, Bolt, Lyft, DiDi, Cabify, FREENOW and local taxis, anywhere in Europe (except Russia, Belarus and Turkey), the United States and Mexico. It also shows the time and cost of the same trip by public transport, shared scooter or e-bike, your own bike, and on foot.

1. The rider sets an exact pickup and destination: search an address, tap the map, use their location, drag the pins, or pick a saved or recent place.
2. The app gets the real driving route (distance and time) and estimates each company's fare, shown as a price range. A fixed fare is used where one applies (Madrid airport €33). A live price is used when a company's API is connected.
3. Results are sorted cheapest first. "Open Uber" opens Uber with both points filled in, so the rider sees the exact price and books. For the others, the destination is copied so the rider can paste it.

No rider accounts or passwords are involved.

## Run it

- **Quickest:** open `index.html` in a browser.
- **With the server** (needed for live prices; also lets phones install it as an app): `node server/server.js`, then open http://localhost:8080. Needs Node.js 18 or newer.
- **Online:** put the folder on any static host (Netlify, GitHub Pages, Vercel). Over https, phones can use "Add to Home Screen" and it works like an app.

## "What did it cost?" price reports

Farecheck shows only real ride prices by default (`estimates: false` in `js/config.js`): official flat fares, live quotes and prices the rider types in. Add `?estimates=1` to the address to see the estimates this section describes.

After a rider opens a ride app and comes back to Farecheck, it asks what price the app showed. Every ride also has a "What did it cost?" link. Reports make the estimates more accurate:

- **Without a server** (`reportsApi: ''` in `js/config.js`): reports stay on the phone and correct only that rider's own estimates, tagged "Your reports (N)".
- **With the server** (`reportsApi: '/api'`, or your server's full address for the phone apps): reports are shared. Once a ride type has 5 reports from the last 60 days, everyone's estimate for it is corrected and tagged "Rider reports (N)". The correction is the median of (price paid ÷ rate-card price), so one wrong answer can't move it much.

Reports are anonymous: city, ride type, distance, minutes, price, demand level, hour and weekday. They're stored in `server/data/reports.jsonl` (not committed). The server checks each one, refuses prices far from the rate card, and allows 30 reports an hour per address. Fixed fares and live prices don't ask.

To see what people have reported: `GET /api/calibration?city=madrid`.

## Real prices from the ride apps

Phones don't let one app read another, and Uber's developer terms forbid showing its data next to competitors. So "Get the real prices" opens each company's app in turn with the trip, the rider types the price it shows, and the list is ranked by those prices. They count for that trip only, and also feed the price reports above. "Search in" limits everything to one company. Booking and payment always happen in the ride app.

## Kinds of car, safety and reviews

- **Kinds of car** (`js/rides.js`): All cars, Fast, Comfort, Big van and Luxury, above the ride prices. The extra rides are priced as a typical multiple of the company's ordinary car and tagged "Estimate". Not every town has them.
- **Landmarks** (`js/landmarks.js`): our own small drawing for each city or country, in front of the country's flag, next to its name. A place without one shows its country's.
- **Safety and reviews:** each company lists the safety features it describes, with the source. Riders can give 1 to 5 stars for safety and comfort. Without a server, stars stay on the phone. With `reportsApi` set, they go to `POST /api/ratings` and the average shows once a company has 5 ratings in that city. Never add invented ratings: that is illegal in the EU, the UK and the US.

## Phone apps and app stores

The app is wrapped for iOS and Android with [Capacitor](https://capacitorjs.com). Projects are in `ios/` and `android/`, and the app is free.

- `npm install`, then `npm run sync` copies the web app into both projects. Run it after every change.
- `npm run ios` / `npm run android` opens Xcode / Android Studio.
- Inside the app, "My location" uses the phone's native location permission.
- Store materials are in `store/`: listing text in English and Spanish (`LISTING.md`), privacy policy page, privacy questionnaire answers, screenshots and graphics.
- **`store/RELEASE-GUIDE.md` walks through publishing step by step, including what to fix first.**
- `scripts/make-art.js` redraws the icon, splash and feature graphic. `scripts/make-screenshots.js` remakes the store screenshots.

Needs Node.js 24+. Builds need Xcode (on a Mac) and Android Studio.

## Files

| File | What it holds |
|---|---|
| `js/config.js` | **Settings: Google Maps key, live-price server** |
| `js/providers.js` | **Fare tables, cities, fixed fares and app links** |
| `js/maps.js` | Map, address search and routes, for OpenStreetMap or Google Maps |
| `js/app.js` | Screen logic: search box, pins, saved places, results |
| `index.html`, `styles.css` | Layout and look (light and dark, phone and desktop) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Lets phones install it as an app and open it offline |
| `server/` | Optional server for live prices from partner APIs |
| `ios/`, `android/`, `capacitor.config.json` | Native app projects (Capacitor) |
| `scripts/` | Web build for the apps, artwork and screenshot generators |
| `store/` | Listing text, privacy policy, privacy answers, screenshots, graphics, release guide |

## Fares: what's real and what's a sample

Each product in `js/providers.js` has `rates: 'official'` or `rates: 'sample'`. The app shows a **"Estimate"** tag on sample ones.

The app picks the prices from the pickup: a listed city if one is close, otherwise the country. Each entry's `source` text says where its taxi rates come from and what's left out, and the app shows it under the results.

| Taxi rates | Where |
|---|---|
| Published tariff | Madrid, Barcelona, Lisbon and all Portugal, Dublin and all Ireland, Amsterdam and all the Netherlands, Paris, London, Berlin, Munich, Hamburg, Frankfurt, Rome, Vienna, Brussels, Geneva, Warsaw, Prague, Budapest, New York, Los Angeles, Chicago, San Francisco, Boston, Washington DC, Miami |
| Only the airport flat fare | Milan (Malpensa), Athens |
| Estimate | everywhere else: one typical price level per country |

**Read these as a starting point, not as checked against the official pages.** The figures were collected from web search summaries in December 2026, and some come from news or price portals (Munich, Hamburg and Frankfurt date from 2024 and 2025; Los Angeles from 2023; Chicago from travel guides). London is a formula fitted to TfL's table of typical fares. Flat-fare zones are approximate outlines. Public holidays and most airport, toll and luggage extras aren't handled.

Outside Madrid, Barcelona and Lisbon, app prices are the local taxi price times a fixed share (`APP_LEVEL` in `js/regions.js`), because the companies don't publish rate cards. Which apps are shown in which country is also a best effort: FREENOW's nine countries and much of Bolt's list were confirmed, Uber's only in part. Outside the listed cities the public transport ticket is a typical price for the country.

Uber, Bolt and Cabify don't publish fixed per-km rates. Their prices are set per trip, so the only exact source is their API (see "Live prices").

Each product looks like this:

```js
{ id: 'uberx', provider: 'uber', name: 'UberX', rates: 'sample',
  base: 1.20, perKm: 1.05, perMin: 0.20, booking: 0.90, minimum: 6.00, surge: true }
```

Fare = `max(minimum, base + perKm × km + perMin × minutes) + booking`, then multiplied by the "Demand right now" range. `steps: [[7, 2.70], [Infinity, 2.50]]` replaces `perKm` when the price per km changes along the trip. `surge: false` means a metered taxi, with a `night` tariff. `taxi: true` lets taxi-only fixed fares apply.

## Google Maps

With a Google key the app uses Google for the map, address search (Places) and routes **with live traffic**, which makes trip times, and so prices, more accurate. Without a key it uses free OpenStreetMap services. When a key is set, a "Map data" menu lets you switch between the two.

To turn it on:
1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and turn on billing. Google gives a monthly free allowance, and usage beyond it is paid.
2. Under "APIs & Services", enable **Maps JavaScript API**, **Places API (New)**, **Geocoding API** and **Routes API**.
3. Create an API key. Restrict it to your website's address (HTTP referrers) and to those four APIs.
4. Paste it into `googleMapsKey` in `js/config.js`.
5. Optional: create a Map ID (Map management) for custom styling and paste it into `googleMapId`.

If the key is wrong or Google can't load, the app says so and falls back to OpenStreetMap.

**Testing status:** the Google code path was tested against a stand-in for Google's API, because this build environment can't reach Google. Do one check with a real key before launch.

## Live prices

Estimates get close, but only the company can give the exact price.

1. Run `node server/server.js` (or deploy it) and set `quotesApi: '/api/quotes'` in `js/config.js`.
2. Each company gets an adapter in `server/adapters/`. `uber.js` is the placeholder to fill in once Uber approves API access. Keys go in environment variables, never in the web page.
3. Rides with a live quote show a green **"Live"** tag. The rest keep their estimate.

To see it working now, run `FARECHECK_DEMO_LIVE=1 node server/server.js`. Bolt then shows a demo "Live" price. Delete `server/adapters/example.js` before launch.

Who to ask:
- **Uber:** affiliate and partner programmes for price-estimate access. The trip-prefill link is already Uber's official one.
- **Bolt, Cabify, FREENOW (now FREENOW by Lyft):** business and partner teams, for price data and a link that opens the app with the trip filled in. When you get a link, replace `link` in `PROVIDERS` and set `prefills: true`.

**Don't** log into riders' accounts or read prices out of the apps automatically. It breaks the companies' terms, gets riders banned, and means holding other people's passwords under GDPR.

## Ways to get there

Above the ride prices, five cards compare every way of making the trip: **taxi or ride** (cheapest ride), **metro or bus**, **rental bike or scooter** (the cheapest one really on offer in that city, from `js/bikes.js`), **own bike** and **walk**. Each shows time and price, and "Fastest" marks the quickest. Tapping a card draws that route on the map.

| Way | Route and time | Price |
|---|---|---|
| Taxi or ride | Driving route (live traffic with Google) | Cheapest ride from the list below |
| Metro or bus | Google transit route, with line names and fare where Google has them. Without Google: an estimate (10 min walking, 5 min waiting, 25 km/h on board) | Official 2026 single tickets: Madrid €1.50–€2.00 by stations (estimated from distance), Barcelona €2.90, Lisbon €1.90 |
| Scooter or e-bike | Cycling route | **Sample** rate: about €1 to unlock + €0.25–0.30/min. Replace with the companies operating in each city |
| Own bike | Cycling route | Free |
| Walk | Walking route | Free |

Ticket prices come from news coverage of CRTM (Madrid), TMB (Barcelona) and Metro de Lisboa/Carris (Lisbon) 2026 fares. Check them before launch. Madrid plans a flat €1.50 metro single for zone A. Change `transit.fare` in `js/providers.js` when it starts. Not handled yet: airport metro supplements, passes and 10-trip tickets.

Without a Google key, walking and cycling routes come from the free FOSSGIS routers (routing.openstreetmap.de), which are for light use only.

## Saved and recent places

Tap the star in a box to save a place. Every place used in a trip is remembered as recent. Both show up when the rider taps an empty box. Places far from the other end of the trip are left out. They're stored only in the rider's browser.

## Adding a city

Add a row to `AREAS` in `js/regions.js`: country code, name, centre, radius in km, its `taxi` rates and `source`. Anything left out comes from the country's row in `COUNTRIES`. It appears in the menu automatically. Keys must be 2 to 24 lowercase letters or digits.

## Credits (off by default)

`js/credits.js` and `server/credits.js` can charge 1 credit (1 cent) per ride price search, with Stripe top-ups and a free half hour a day in quiet hours. The app is free while `creditsApi` in `js/config.js` is empty. Setup: [store/CREDITS-GUIDE.md](store/CREDITS-GUIDE.md). Add `?credits=test` to the app's address to try it with pretend money.

## Ads and paid links (off by default)

`js/ads.js` holds ads sold directly to businesses, and `partnerLinks` in `js/config.js` holds paid links from ride companies. See [store/ADS-GUIDE.md](store/ADS-GUIDE.md).

## Free services used when there's no Google key

| Job | Service | Note |
|---|---|---|
| Map tiles | OpenStreetMap | Light use only. Use a paid tile provider or Google for launch |
| Address search | Photon (komoot) | Fair use only |
| Backup address search | OpenStreetMap Nominatim, only when Photon fails and the rider taps to search | Light use only |
| Driving route | OSRM demo server | Not for production; no live traffic, so times get a 20% padding |
| Walking and cycling routes | FOSSGIS OSRM (routing.openstreetmap.de) | Light use only |
| Public transport | none (estimated) | Use Google for real routes and timetables |

If routing fails, the app falls back to a straight-line estimate and says so.

## Next steps

- Check every published tariff against its official page; add real ones for more cities
- Public holidays for night tariffs; airport supplements
- Spanish, Portuguese and other languages
- App store versions with Capacitor (same code, wrapped as iOS and Android apps)
