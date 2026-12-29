/*
 * Opening each company's app, or its page in the App Store / Google Play when it isn't on the phone.
 *
 *  - Android: the browser does it by itself. An "intent" link opens the app, or the store page if it is missing.
 *  - iPhone: a website cannot see which apps are installed, and Safari shows an error for an app link that
 *    nobody answers. So the app asks once per company, remembers the answer, and offers the store if nothing opens.
 *  - Computers: the company's website, as before.
 *
 * `deep` opens the app on this trip. Uber's and Lyft's links are the companies' own. Bolt's, Cabify's and FREENOW's are
 * not documented for the public; other apps use them, and they can stop working. The destination is also copied.
 * Without `deep`, iPhones go to the store page, which shows "Open" when the app is there and "Get" when it isn't.
 */
{
  const e = encodeURIComponent;
  const stop = p => ({ loc: { latitude: p.lat, longitude: p.lng }, name: p.label });
  window.APPS = {
    uber: { ios: '368677368', android: 'com.ubercab', deep: (a, b) => PROVIDERS.uber.link(a, b) },
    lyft: { ios: '529379082', android: 'me.lyft.android', deep: (a, b) => PROVIDERS.lyft.link(a, b),
      intent: (a, b) => `lyft://ridetype?id=lyft&pickup[latitude]=${a.lat}&pickup[longitude]=${a.lng}&destination[latitude]=${b.lat}&destination[longitude]=${b.lng}` },
    bolt: { ios: '675033630', android: 'ee.mtakso.client',
      deep: (a, b) => `taxify://action/bookaride?pickup=my_location&dropoff_latitude=${b.lat}&dropoff_longitude=${b.lng}&dropoff_title=${e(b.label)}` },
    cabify: { ios: '476087442', android: 'com.cabify.rider', deep: (a, b) => `cabify://cabify/journey?json=${e(JSON.stringify({ stops: [stop(a), stop(b)] }))}` },
    freenow: { ios: '357852748', android: 'taxi.android.client',
      deep: (a, b) => `mytaxi://de.mytaxi.passenger/order?pickup_coordinate=${a.lat},${a.lng}&destination_coordinate=${b.lat},${b.lng}` },
    didi: { ios: '1362398401', android: 'com.didiglobal.passenger', intent: () => 'https://didirider.page.link/' }
  };
  // Rental bikes and scooters, by the name in js/bikes.js. Only apps whose store page was found; the rest open their website.
  const RENTALS = {
    Lime: { ios: '1199780189' }, Dott: { ios: '1440301673' }, Voi: { ios: '1395921017', android: 'io.voiapp.voi' }, Bolt: { ios: '675033630', android: 'ee.mtakso.client' },
    nextbike: { ios: '504288371', android: 'de.nextbike' }, 'Donkey Republic': { ios: '933526449', android: 'com.donkeyrepublic.bike.android' },
    'V\u00e9lib\u2019': { ios: '577807727' }, ECOBICI: { ios: '1608397837' }, BiciMAD: { ios: '1263402487' }, 'Citi Bike': { ios: '641194843' }, Bluebikes: { ios: '1250203009' }, 'Bay Wheels': { ios: '1233398899' }
  };

  const NATIVE = !!window.Capacitor?.isNativePlatform?.(), UA = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(UA);
  window.STORE_NAME = ANDROID ? 'Google Play' : 'the App Store';
  const store = app => ANDROID ? app.android && `https://play.google.com/store/apps/details?id=${app.android}` : IOS && app.ios ? `https://apps.apple.com/app/id${app.ios}` : '';

  function intentLink(url, app) {
    const [, scheme, rest] = /^(\w+):\/\/(.*)$/.exec(url);
    return `intent://${rest.replace(/\[/g, '%5B').replace(/\]/g, '%5D')}#Intent;scheme=${scheme};package=${app.android};S.browser_fallback_url=${e(store(app))};end`;
  }

  /**
   * Where a company's "Open" button goes on this device: { href, tab, ask, store }.
   * tab: open in a new tab. ask: check first that the rider has the app (see above).
   */
  window.openLink = function (id, web, a, b) {
    const app = APPS[id], shop = app && store(app);
    if (!shop) return { href: web, tab: true };
    if (ANDROID && !NATIVE) { const url = (app.intent || app.deep)?.(a, b); return { href: url ? intentLink(url, app) : shop }; }
    return app.deep ? { href: app.deep(a, b), ask: true, store: shop } : { href: shop };
  };
  window.rentalLink = (name, web) => store(RENTALS[name.replace(/ electric$/, '')] || {}) || web;
}
