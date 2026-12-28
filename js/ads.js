/*
 * Ads sold directly to businesses. Used by the app and by server/credits.js. How to sell and add them: store/ADS-GUIDE.md.
 * An ad never changes the order of the ride prices, and is always labelled "Ad".
 *
 *   { id: 'cafe1', business: 'Café Sol', title: 'Coffee while you wait', text: '2 for 1 until noon, next to Sol station.',
 *     link: 'https://example.com', countries: ['es'], until: '2027-01-31' }
 *
 * id: small letters and numbers, never reused. link: must start with https://. countries (pickup country) and until (last day) are optional.
 */
(() => {
  const ADS = [];

  // Shown only in the ?credits=test preview. Not real businesses.
  const EXAMPLES = [
    { id: 'example1', business: 'Example Café', title: 'Coffee while you wait', text: 'This is what an ad from a local café could look like.', link: 'https://example.com' },
    { id: 'example2', business: 'Example Hotel', title: 'Stay near the station', text: 'This is what an ad from a hotel could look like.', link: 'https://example.com' }
  ];
  const running = (cc, list = ADS) => list.filter(a => /^https:\/\//.test(a.link) && (!a.until || Date.now() < Date.parse(a.until + 'T23:59:59Z')) && (!a.countries || !cc || a.countries.includes(cc)));
  const api = { ADS, EXAMPLES, running, SECONDS: 10, PER_CREDIT: 2, PER_DAY: 20 };
  if (typeof module !== 'undefined') module.exports = api; else window.FARECHECK_ADS = api;
})();
