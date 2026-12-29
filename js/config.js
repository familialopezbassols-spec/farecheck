/*
 * App settings. This is the only file you need to touch to switch services on.
 */
window.FARECHECK_CONFIG = {
  // false: a ride shows a price only when it is a real one (an official flat fare, a live quote, or the
  // price the rider typed in from the app). true: also show price estimates. Try it with ?estimates=1
  estimates: false,

  // Google Maps Platform API key. Leave empty to use the free OpenStreetMap services.
  // With a key, the app uses Google for the map, address search (Places) and routes
  // with live traffic. Enable these APIs on the key's Google Cloud project:
  //   Maps JavaScript API, Places API (New), Geocoding API, Routes API
  // and restrict the key to your website's address (HTTP referrers). See README.
  googleMapsKey: '',

  // Optional Google "Map ID" (Cloud Console > Map management) for custom map styling.
  // Google's DEMO_MAP_ID is used when empty, which is fine for testing.
  googleMapId: '',

  // Optional: your Uber client ID, added to every "Open Uber" link as client_id so Uber can
  // attribute trips to you. Check Uber's affiliate instructions for the exact tracking they need.
  uberClientId: '',

  // Optional: where "What did it cost?" price reports are sent and corrections are read from:
  // your server's /api address, e.g. '/api' (same server) or 'https://api.yoursite.com/api'.
  // Empty: reports stay on the phone and only correct that phone's own estimates.
  reportsApi: '',

  // Optional: credits (1 credit = 1 taxi and ride price search). Your server's /api address, as above.
  // Empty: the app is free. Read store/CREDITS-GUIDE.md first. Try it with pretend money: ?credits=test
  creditsApi: '',

  // Optional: counts taps on ads and ride buttons, to show companies how many riders you send them.
  // Your server's /api address. See store/ADS-GUIDE.md.
  clicksApi: '',

  // Optional: links a company gives you when it agrees to pay for riders, by company:
  // { freenow: 'https://...', bolt: 'https://...' }. The app then says that it may earn money from them.
  partnerLinks: {},

  // Optional: your server endpoint for live quotes from partner APIs. See README and server/.
  // Example: '/api/quotes'
  quotesApi: ''
};
