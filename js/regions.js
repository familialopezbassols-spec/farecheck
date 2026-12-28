/*
 * Every country and city beyond the three in providers.js: all of Europe, the United States and Mexico.
 *
 *  - COUNTRIES has one row per country. It becomes an "Anywhere else in <country>" entry, used
 *    for any pickup that isn't near a listed city.
 *  - AREAS has the cities with their own published taxi tariff (or that are useful in the menu).
 *
 * Both are turned into the same shape as the entries in providers.js and added to window.CITIES.
 *
 * What is real: taxi rates marked official:true come from a published tariff, named in `source`.
 * Everything else is a rough estimate and is tagged so in the app: country taxi rates are typical
 * levels, and Uber, Bolt, Lyft and DiDi don't publish rate cards, so theirs are derived from the local
 * taxi rate (see APP_LEVEL). Rider price reports then correct them.
 */
{
  // currency: [roughly how many per euro, rounding step, decimals]. Used for display and for
  // sanity limits on price reports, never to convert a fare.
  const CURRENCIES = {
    EUR: [1, 1, 2], USD: [1.17, 1, 2], GBP: [.87, 1, 2], CHF: [.93, 1, 2], PLN: [4.25, 1, 2], RON: [5.1, 1, 2], BAM: [1.96, 1, 2],
    SEK: [11, 5, 0], NOK: [11.7, 5, 0], DKK: [7.46, 5, 0], CZK: [24.3, 5, 0], MDL: [19.7, 5, 0], UAH: [49, 5, 0],
    MKD: [61.5, 10, 0], ALL: [97, 10, 0], RSD: [117, 10, 0], ISK: [142, 100, 0], HUF: [385, 50, 0], MXN: [21, 5, 0]
  };
  window.currencyInfo = c => { const [perEuro, step, dp] = CURRENCIES[c] || [1, 1, 2]; return { perEuro, step, dp }; };

  // Ride-app price as a share of the local taxi price.
  const APP_LEVEL = { uber: .85, bolt: .78, lyft: .82 };
  const KM_PER_MILE = 1.609344;
  const mile = perMile => perMile / KM_PER_MILE;
  // Meters that charge distance OR time: time only counts while crawling, about a fifth of a city trip.
  const waiting = perHour => perHour / 60 * .22;
  const from2027 = (before, after) => () => (new Date() >= new Date(2027, 0, 1) ? after : before);
  const NL = from2027({ base: 4.31, perKm: 3.17, perMin: .52 }, { base: 4.50, perKm: 3.31, perMin: .55 })();

  // code: [name, currency, time zone, [lat, lng, zoom], [taxi start, per km, per min], ticket, apps, options]
  // apps: u Uber, b Bolt, f FREENOW, l Lyft, d DiDi. FREENOW is only shown in listed cities.
  // appRates: ride-app rates of their own, where the local taxi price says little about them.
  // taxiApps: Uber/Bolt there mostly send ordinary taxis, so their price follows the meter.
  const COUNTRIES = {
    al: ['Albania', 'ALL', 'Europe/Tirane', [41.15, 20.1, 7], [300, 100, 5], 40, ''],
    ad: ['Andorra', 'EUR', 'Europe/Andorra', [42.54, 1.57, 11], [3.5, 1.5, .1], 2, ''],
    at: ['Austria', 'EUR', 'Europe/Vienna', [47.6, 14.1, 7], [4, 1.8, .3], 3, 'ubf'],
    be: ['Belgium', 'EUR', 'Europe/Brussels', [50.6, 4.6, 8], [2.8, 2.3, .4], 2.8, 'ub'],
    ba: ['Bosnia and Herzegovina', 'BAM', 'Europe/Sarajevo', [44.2, 17.8, 7], [2.5, 1.8, .1], 2, ''],
    bg: ['Bulgaria', 'EUR', 'Europe/Sofia', [42.7, 25.3, 7], [1.2, .8, .1], .8, 'b', { taxiApps: true }],
    hr: ['Croatia', 'EUR', 'Europe/Zagreb', [45.1, 15.6, 7], [2.5, 1.05, .08], 1, 'ub'],
    cy: ['Cyprus', 'EUR', 'Asia/Nicosia', [35.05, 33.2, 9], [3.8, .85, .1], 2.4, 'b', { taxiApps: true }],
    cz: ['Czechia', 'CZK', 'Europe/Prague', [49.8, 15.5, 7], [60, 36, 1.5], 30, 'ub'],
    dk: ['Denmark', 'DKK', 'Europe/Copenhagen', [56, 10.4, 7], [50, 13, 6], 24, 'ub', { taxiApps: true }],
    ee: ['Estonia', 'EUR', 'Europe/Tallinn', [58.7, 25.5, 7], [3.5, .9, .15], 2, 'ub'],
    fi: ['Finland', 'EUR', 'Europe/Helsinki', [62.5, 26, 5], [5.5, 1.15, .9], 3.3, 'ub'],
    fr: ['France', 'EUR', 'Europe/Paris', [46.6, 2.4, 6], [3, 1.9, .14], 1.9, 'ubf'],
    de: ['Germany', 'EUR', 'Europe/Berlin', [51.2, 10.4, 6], [4.2, 2.4, .14], 3.3, 'ubf'],
    gr: ['Greece', 'EUR', 'Europe/Athens', [38.6, 23, 6], [1.8, .95, .08], 1.2, 'ubf', { taxiApps: true, minimum: 4 }],
    hu: ['Hungary', 'HUF', 'Europe/Budapest', [47.2, 19.4, 7], [1100, 450, 25], 450, 'ub', { taxiApps: true }],
    is: ['Iceland', 'ISK', 'Atlantic/Reykjavik', [64.9, -18.6, 6], [900, 380, 60], 690, ''],
    // National maximum fare: the first 500 m are inside the €4.40 / €5.40 start price.
    ie: ['Ireland', 'EUR', 'Europe/Dublin', [53.4, -7.9, 7], { base: 3.74, perKm: 1.32, perMin: waiting(28.2), minimum: 4.40, night: { base: 4.50, perKm: 1.81, perMin: waiting(38.4), minimum: 5.40 } }, 2, 'ubf', {
      taxiApps: true, official: true, isNight: d => d.getHours() >= 20 || d.getHours() < 8 || d.getDay() === 0,
      source: 'Ireland taxi: National Transport Authority maximum fares in force since December 2024 (standard: €4.40 start with the first 500 m, €1.32/km; evenings and Sundays €1.81/km). Long trips cost more per km after the first part. A booking fee can be added.' }],
    it: ['Italy', 'EUR', 'Europe/Rome', [42.8, 12.4, 6], [4, 1.4, .12], 1.7, 'uf', { taxiApps: true }],
    xk: ['Kosovo', 'EUR', 'Europe/Belgrade', [42.6, 20.9, 9], [1.8, .8, .05], .6, ''],
    lv: ['Latvia', 'EUR', 'Europe/Riga', [56.9, 24.8, 7], [2.3, .85, .15], 1.8, 'b'],
    li: ['Liechtenstein', 'CHF', 'Europe/Vaduz', [47.15, 9.54, 11], [7, 4, .25], 3, ''],
    lt: ['Lithuania', 'EUR', 'Europe/Vilnius', [55.2, 23.9, 7], [2.2, .9, .12], 1.25, 'ub'],
    lu: ['Luxembourg', 'EUR', 'Europe/Luxembourg', [49.75, 6.1, 9], [3, 3, .2], 0, 'u', { ticketNote: 'Public transport is free across Luxembourg (second class).' }],
    mt: ['Malta', 'EUR', 'Europe/Malta', [35.92, 14.4, 11], [5, 1.6, .15], 2.5, 'ub'],
    md: ['Moldova', 'MDL', 'Europe/Chisinau', [47.2, 28.5, 7], [45, 9, 1], 6, ''],
    mc: ['Monaco', 'EUR', 'Europe/Monaco', [43.738, 7.424, 14], [6, 2.5, .2], 2.5, ''],
    me: ['Montenegro', 'EUR', 'Europe/Podgorica', [42.8, 19.3, 8], [1.2, 1, .05], 1, ''],
    nl: ['Netherlands', 'EUR', 'Europe/Amsterdam', [52.2, 5.3, 7], NL, 3.2, 'ub', { official: true,
      source: 'Netherlands taxi: national maximum fare (Rijksoverheid), €4.31 + €3.17/km + €0.52/min in 2026 and €4.50 + €3.31/km + €0.55/min from 1 January 2027. Many taxis charge less.' }],
    mk: ['North Macedonia', 'MKD', 'Europe/Skopje', [41.6, 21.7, 8], [60, 38, 3], 35, ''],
    no: ['Norway', 'NOK', 'Europe/Oslo', [61.5, 9.5, 5], [100, 16, 8], 44, 'ub'],
    pl: ['Poland', 'PLN', 'Europe/Warsaw', [52, 19.3, 6], [9, 4, .2], 4.4, 'ubf'],
    pt: ['Portugal', 'EUR', 'Europe/Lisbon', [39.6, -8.2, 6], [2.05, .60, .37], 2, 'ub', { official: true,
      source: 'Portugal taxi: new national tariff for 2027 (€2.05 start, €0.60/km and €0.37/min, 7:00–22:00). Taxis have until 21 January 2027 to change their meters. Night and holiday prices are higher and not included yet.' }],
    ro: ['Romania', 'RON', 'Europe/Bucharest', [45.9, 25, 6], [3.5, 3.5, .4], 5, 'ub'],
    sm: ['San Marino', 'EUR', 'Europe/San_Marino', [43.94, 12.46, 12], [5, 1.6, .15], 2, ''],
    rs: ['Serbia', 'RSD', 'Europe/Belgrade', [44.2, 20.9, 7], [270, 110, 8], 0, '', { ticketNote: 'Buses and trams are free inside Belgrade. Other towns charge a small fare.' }],
    sk: ['Slovakia', 'EUR', 'Europe/Bratislava', [48.7, 19.5, 7], [2.5, 1.2, .1], 1.4, 'ub'],
    si: ['Slovenia', 'EUR', 'Europe/Ljubljana', [46.1, 14.8, 8], [2, 1.3, .1], 1.3, 'ub'],
    es: ['Spain', 'EUR', 'Europe/Madrid', [40, -3.6, 6], [3, 1.25, .1], 1.6, 'ub'],
    se: ['Sweden', 'SEK', 'Europe/Stockholm', [61.5, 15.5, 5], [65, 17.5, 7.8], 43, 'ub'],
    ch: ['Switzerland', 'CHF', 'Europe/Zurich', [46.8, 8.2, 7], [7, 4, .25], 4.4, 'ub'],
    ua: ['Ukraine', 'UAH', 'Europe/Kyiv', [49, 31.2, 6], [100, 20, 2], 15, 'ub'],
    gb: ['United Kingdom', 'GBP', 'Europe/London', [54, -2.5, 5], [3.5, 1.6, .12], 2.5, 'ub', { units: 'mi' }],
    // The US spans several time zones, so it has none here: the phone's own clock is used.
    us: ['United States', 'USD', null, [39.5, -97, 4], [3.25, 1.75, .11], 2, 'ul', { units: 'mi' }],
    // Several time zones too. Street taxis are cheaper than the apps here. Published figures for the apps disagree, so these sit in between.
    mx: ['Mexico', 'MXN', null, [23.8, -102.3, 5], [15, 8, .5], 12, 'ud', {
      appRates: { uber: { base: 15, perKm: 4.8, perMin: 1.6, minimum: 38 }, didi: { base: 14, perKm: 4.4, perMin: 1.5, minimum: 35 } },
      source: 'Mexico: taxi prices are a rough guess for the whole country. Many taxis have no meter, so agree the price before you get in.' }]
  };
  const ALIAS = { va: 'it', gi: 'gb', im: 'gb', je: 'gb', gg: 'gb', fo: 'dk', ax: 'fi', sj: 'no', pr: 'us', vi: 'us' };

  // Flat-fare zones. Outlines are approximate: a trip starting right on an edge may be off.
  const PARIS_RIGHT = { polygon: [[48.8270, 2.3900], [48.8290, 2.4050], [48.8350, 2.4080], [48.8470, 2.4150], [48.8640, 2.4140], [48.8770, 2.4090], [48.8890, 2.3970],
    [48.9000, 2.3860], [48.9010, 2.3590], [48.9010, 2.3440], [48.9000, 2.3290], [48.8950, 2.3130], [48.8870, 2.2920], [48.8790, 2.2790], [48.8720, 2.2720], [48.8610, 2.2660],
    [48.8480, 2.2550], [48.8370, 2.2530], [48.8345, 2.2620], [48.8389, 2.2691], [48.8466, 2.2754], [48.8557, 2.2875], [48.8597, 2.2922], [48.8637, 2.3010], [48.8635, 2.3190],
    [48.8600, 2.3300], [48.8570, 2.3400], [48.8530, 2.3460], [48.8505, 2.3560], [48.8450, 2.3660], [48.8355, 2.3800]] };
  const PARIS_LEFT = { polygon: [[48.8270, 2.3900], [48.8355, 2.3800], [48.8450, 2.3660], [48.8505, 2.3560], [48.8530, 2.3460], [48.8570, 2.3400], [48.8600, 2.3300], [48.8635, 2.3190],
    [48.8637, 2.3010], [48.8597, 2.2922], [48.8557, 2.2875], [48.8466, 2.2754], [48.8389, 2.2691], [48.8345, 2.2620], [48.8330, 2.2760], [48.8320, 2.2880], [48.8260, 2.3050],
    [48.8210, 2.3250], [48.8170, 2.3440], [48.8170, 2.3600], [48.8190, 2.3690], [48.8230, 2.3860]] };
  const CDG = { circle: [49.0097, 2.5600], radiusKm: 4 }, ORLY = { circle: [48.7262, 2.3652], radiusKm: 2.8 };
  const AURELIAN = { polygon: [[41.9115, 12.4765], [41.9085, 12.4880], [41.9130, 12.4985], [41.9092, 12.5011], [41.9075, 12.5085], [41.8975, 12.5110], [41.8915, 12.5150], [41.8858, 12.5093],
    [41.8815, 12.5020], [41.8765, 12.5030], [41.8737, 12.5017], [41.8710, 12.4930], [41.8762, 12.4815], [41.8770, 12.4720], [41.8840, 12.4740], [41.8885, 12.4615], [41.9020, 12.4660], [41.9115, 12.4710]] };
  const MANHATTAN = { polygon: [[40.6990, -74.0150], [40.7280, -74.0160], [40.7630, -74.0020], [40.8020, -73.9730], [40.8510, -73.9470], [40.8790, -73.9280], [40.8720, -73.9100],
    [40.8350, -73.9345], [40.8080, -73.9330], [40.7960, -73.9290], [40.7760, -73.9420], [40.7430, -73.9700], [40.7280, -73.9710], [40.7100, -73.9770], [40.7040, -73.9990]] };
  const flat = (name, price, a, b) => ({ name, price, taxiOnly: true, zones: [a, b] });
  const weekday = d => d.getDay() >= 1 && d.getDay() <= 5;

  // key: { cc, name, center, radius (km), taxi, official, source, ... }. Anything left out comes from the country.
  const AREAS = {
    // Berlin, Hamburg, Munich: the price per km falls with distance -> steps: [[up to km, rate], ..., [Infinity, rate]]
    berlin: { cc: 'de', name: 'Berlin', center: [52.5200, 13.4050], radius: 28, official: true, ticket: 3.8,
      taxi: { base: 4.30, steps: [[3, 2.80], [7, 2.60], [Infinity, 2.10]], perMin: waiting(39) },
      source: 'Berlin taxi: published city tariff (€4.30 start; €2.80/km to 3 km, €2.60 to 7 km, then €2.10; waiting €39/h).' },
    munich: { cc: 'de', name: 'Munich', center: [48.1374, 11.5755], radius: 32, official: true, ticket: 4.1,
      taxi: { base: 5.90, steps: [[7, 2.70], [Infinity, 2.50]], perMin: waiting(39) },
      source: 'Munich taxi: city tariff as listed by taxirechner.de (€5.90 start; €2.70/km to 7 km, then €2.50; waiting €39/h).' },
    hamburg: { cc: 'de', name: 'Hamburg', center: [53.5511, 9.9937], radius: 25, official: true, ticket: 3.9,
      taxi: { base: 4.50, steps: [[9, 2.70], [Infinity, 2.00]], perMin: waiting(38) },
      source: 'Hamburg taxi: city tariff as listed by taxirechner.de in February 2025 (€4.50 start; €2.70/km to 9 km, then €2.00; waiting €38/h).' },
    frankfurt: { cc: 'de', name: 'Frankfurt', center: [50.1109, 8.6821], radius: 20, official: true, ticket: 3.8,
      taxi: { base: 4.00, perKm: 2.40, perMin: waiting(38) },
      source: 'Frankfurt taxi: city tariff as listed by taxirechner.de in December 2024 (€4.00 start, €2.40/km, waiting €38/h).' },
    paris: { cc: 'fr', name: 'Paris', center: [48.8566, 2.3522], radius: 32, official: true, ticket: 2.55,
      taxi: { base: 3.00, perKm: 1.30, perMin: waiting(39.55), minimum: 8, night: { perKm: 1.66, perMin: waiting(52.56) } },
      // Tariff A runs 10:00-17:00 Monday to Saturday; B covers the rest of the week inside Paris.
      isNight: d => d.getDay() === 0 || d.getHours() < 10 || d.getHours() >= 17, nightLabel: 'evening, morning and Sunday tariff',
      fixedFares: [flat('Airport flat fare', 56, CDG, PARIS_RIGHT), flat('Airport flat fare', 65, CDG, PARIS_LEFT), flat('Airport flat fare', 45, ORLY, PARIS_RIGHT), flat('Airport flat fare', 36, ORLY, PARIS_LEFT)],
      source: 'Paris taxi: official 2026 tariffs (€3.00 start; A €1.30/km, B €1.66/km; minimum €8). Airport flat fares: Charles de Gaulle €56 right bank, €65 left bank; Orly €45 and €36. Trips to the suburbs use tariff C (€1.76/km), not included yet.' },
    rome: { cc: 'it', name: 'Rome', center: [41.9028, 12.4964], radius: 32, official: true, ticket: 1.5,
      taxi: { base: 3.50, steps: [[5.5, 1.33], [7, 1.50], [Infinity, 1.73]], perMin: waiting(32.58), minimum: 9, night: { base: 7.50 } },
      isNight: d => d.getHours() >= 22 || d.getHours() < 6, nightLabel: 'night start price',
      fixedFares: [flat('Airport flat fare', 55, { circle: [41.7999, 12.2462], radiusKm: 3.5 }, AURELIAN), flat('Airport flat fare', 40, { circle: [41.7994, 12.5949], radiusKm: 2.2 }, AURELIAN)],
      source: 'Rome taxi: 2026 tariff (€3.50 start, €7.50 at night, €1.33 to €1.73/km as the trip gets longer, minimum €9). Flat fares inside the Aurelian Walls: Fiumicino €55, Ciampino €40. Weekend start price (€5) not included yet.' },
    milan: { cc: 'it', name: 'Milan', center: [45.4642, 9.1900], radius: 25, ticket: 2.2, taxi: { base: 4, perKm: 1.32, perMin: waiting(34.48) },
      fixedFares: [flat('Malpensa flat fare', 114, { circle: [45.6300, 8.7231], radiusKm: 4 }, { circle: [45.4642, 9.1900], radiusKm: 7 })],
      source: 'Milan taxi: €1.32/km, €34.48/h and the €114 Malpensa flat fare are published; the start price is an estimate.' },
    vienna: { cc: 'at', name: 'Vienna', center: [48.2082, 16.3738], radius: 20, official: true, ticket: 3.2,
      taxi: { base: 3.80, steps: [[5, .95], [Infinity, .58]], perMin: .58, booking: 2, night: { base: 4.30, steps: [[5, 1.09], [Infinity, .67]] } },
      isNight: d => d.getHours() >= 23 || d.getHours() < 6 || d.getDay() === 0,
      source: 'Vienna taxi: official tariff in force since June 2023 (day €3.80 + €0.95/km to 5 km, then €0.58/km, plus €0.58/min; nights and Sundays €4.30 + €1.09 and €0.67/km). Includes the €2 fee for ordering by app or phone.' },
    brussels: { cc: 'be', name: 'Brussels', center: [50.8467, 4.3525], radius: 16, official: true, ticket: 2.6,
      taxi: { base: 2.60, perKm: 2.30, perMin: .60, minimum: 8 },
      source: 'Brussels taxi: usual rates listed by visit.brussels (€2.60 + €2.30/km + €0.60/min). The region sets a minimum fare of €8 and lets prices vary.' },
    amsterdam: { cc: 'nl', name: 'Amsterdam', center: [52.3728, 4.8936], radius: 18, ticket: 3.4 },
    dublin: { cc: 'ie', name: 'Dublin', center: [53.3498, -6.2603], radius: 22, ticket: 2 },
    london: { cc: 'gb', name: 'London', center: [51.5074, -.1278], radius: 28, official: true, ticket: 3.1, apps: 'ubf',
      // Fitted to TfL's table of typical fares by distance and time; within about 5% of it for tariff 1.
      taxi: { base: 2.40, perKm: mile(2.05), perMin: .65, minimum: 4.40, night: { perKm: mile(2.70) } },
      isNight: d => !weekday(d) || d.getHours() < 5 || d.getHours() >= 20,
      source: 'London taxi: worked out from TfL\u2019s 2026 table of typical black cab fares (minimum £4.40; 2 miles £12.60\u2013£20.20; 6 miles £33\u2013£42 on weekdays). Evening and weekend prices are approximate.' },
    warsaw: { cc: 'pl', name: 'Warsaw', center: [52.2297, 21.0122], radius: 22, official: true, ticket: 4.4,
      taxi: { base: 10, perKm: 5, perMin: waiting(50) },
      source: 'Warsaw taxi: the city\u2019s maximum prices (10 zł start, 5 zł/km on weekdays 6:00\u201322:00, waiting 50 zł/h). Night and Sunday prices are higher and not included yet.' },
    prague: { cc: 'cz', name: 'Prague', center: [50.0755, 14.4378], radius: 20, official: true, ticket: 39,
      taxi: { base: 70, perKm: 42, perMin: 7 * .22 },
      source: 'Prague taxi: the highest price allowed by the October 2026 price notice (70 Kč start, 42 Kč/km, waiting 7 Kč/min). Many taxis charge less.' },
    budapest: { cc: 'hu', name: 'Budapest', center: [47.4979, 19.0402], radius: 20, official: true, ticket: 500,
      taxi: { base: 1300, perKm: 521, perMin: 130 * .22 },
      source: 'Budapest taxi: official fare since 1 August 2026 (1,300 Ft start, 521 Ft/km, waiting 130 Ft/min). Airport trips start 800 Ft higher, not included yet.' },
    athens: { cc: 'gr', name: 'Athens', center: [37.9838, 23.7275], radius: 30, ticket: 1.2,
      fixedFares: [flat('Airport flat fare', d => d.getHours() < 5 ? 65 : 50, { circle: [37.9364, 23.9445], radiusKm: 3.5 }, { circle: [37.9780, 23.7330], radiusKm: 3.5 })],
      source: 'Athens: the airport flat fare to the centre (€50, or €65 from midnight to 5:00) is the published price since September 2026. Other prices are estimates.' },
    geneva: { cc: 'ch', name: 'Geneva', center: [46.2044, 6.1432], radius: 15, official: true, ticket: 3,
      taxi: { base: 6.30, perKm: 3.20, perMin: .22, night: { perKm: 3.80 } },
      isNight: d => d.getDay() === 0 || d.getHours() >= 20 || d.getHours() < 7 || (d.getDay() === 6 && d.getHours() >= 18),
      source: 'Geneva taxi: canton maximum rates (CHF 6.30 start from the airport, CHF 3.20/km by day, CHF 3.80/km at night and on Sundays).' },
    zurich: { cc: 'ch', name: 'Zurich', center: [47.3769, 8.5417], radius: 15, ticket: 4.6 },
    copenhagen: { cc: 'dk', name: 'Copenhagen', center: [55.6761, 12.5683], radius: 18 },
    stockholm: { cc: 'se', name: 'Stockholm', center: [59.3293, 18.0686], radius: 20 },
    oslo: { cc: 'no', name: 'Oslo', center: [59.9139, 10.7522], radius: 18 },
    helsinki: { cc: 'fi', name: 'Helsinki', center: [60.1699, 24.9384], radius: 18 },

    newyork: { cc: 'us', name: 'New York', center: [40.7549, -73.9840], radius: 32, tz: 'America/New_York', official: true, ticket: 3, ticketOfficial: 'Subway and local bus, $3.00 a ride in 2026 (MTA).', level: { uber: 1.08, lyft: 1.04 },
      taxi: { base: 4.00, perKm: mile(3.50), perMin: .16, night: { base: 6.50 } },
      isNight: d => weekday(d) && d.getHours() >= 16 && d.getHours() < 20, nightLabel: 'includes the $2.50 rush-hour charge',
      fixedFares: [flat('JFK flat fare', d => weekday(d) && d.getHours() >= 16 && d.getHours() < 20 ? 75 : 70, { circle: [40.6446, -73.7797], radiusKm: 3.2 }, MANHATTAN)],
      source: 'New York taxi: TLC fares ($3.00 start + $1.00 improvement charge, $3.50 a mile; JFK and Manhattan $70 flat, $75 at rush hour). State congestion charges, tolls and tip are extra.' },
    losangeles: { cc: 'us', name: 'Los Angeles', center: [34.0522, -118.2437], radius: 45, tz: 'America/Los_Angeles', official: true, ticket: 1.75,
      taxi: { base: 2.85, perKm: mile(2.97), perMin: .11 },
      source: 'Los Angeles taxi: city rate card from 2023 ($2.97 a mile) with a $2.85 start. LAX pickups add $4. Tip is extra.' },
    chicago: { cc: 'us', name: 'Chicago', center: [41.8781, -87.6298], radius: 35, tz: 'America/Chicago', official: true, ticket: 2.5,
      taxi: { base: 3.25, perKm: mile(2.79), perMin: waiting(20) },
      source: 'Chicago taxi: $3.25 start and $2.79 a mile since July 2026, as reported by travel guides. Airport fees and tip are extra.' },
    sanfrancisco: { cc: 'us', name: 'San Francisco', center: [37.7749, -122.4194], radius: 25, tz: 'America/Los_Angeles', official: true, ticket: 3,
      taxi: { base: 3.50, perKm: mile(3.25), perMin: .65 * .22, minimum: 4.15 },
      source: 'San Francisco taxi: SFMTA rates ($4.15 for the first fifth of a mile, then $3.25 a mile; waiting $0.65/min). Airport pickups add $6. Tip is extra.' },
    boston: { cc: 'us', name: 'Boston', center: [42.3601, -71.0589], radius: 20, tz: 'America/New_York', official: true, ticket: 2.4,
      taxi: { base: 2.20, perKm: mile(2.80), perMin: waiting(28), minimum: 2.60 },
      source: 'Boston taxi: city rates ($2.60 for the first seventh of a mile, then $0.40 per seventh; waiting $28/h). Tolls, airport fee and tip are extra.' },
    washington: { cc: 'us', name: 'Washington DC', center: [38.9072, -77.0369], radius: 22, tz: 'America/New_York', official: true, ticket: 2.5,
      taxi: { base: 3.68, perKm: mile(2.56), perMin: waiting(25), minimum: 4 },
      source: 'Washington DC taxi: rates since August 2024 ($4.00 for the first eighth of a mile, $2.56 a mile, waiting $25/h). Tip is extra.' },
    miami: { cc: 'us', name: 'Miami', center: [25.7617, -80.1918], radius: 35, tz: 'America/New_York', official: true, ticket: 2.25,
      taxi: { base: 2.10, steps: [[KM_PER_MILE, mile(5.10)], [Infinity, mile(3.30)]], perMin: waiting(24), minimum: 2.95 },
      source: 'Miami taxi: Miami-Dade County maximum rates ($2.95 for the first sixth of a mile, then $5.10 a mile up to one mile and $3.30 after). Airport fee and tip are extra.' },
    mexicocity: { cc: 'mx', name: 'Mexico City', center: [19.4326, -99.1332], radius: 32, tz: 'America/Mexico_City', official: true, ticket: 5, ticketOfficial: 'Metro, 5 pesos a ride in 2026. Metrob\u00fas is 6 pesos.',
      taxi: { base: 8.74, perKm: 4.28, perMin: waiting(85.6), night: { base: 10.48, perKm: 5.12, perMin: waiting(102.4) } },
      isNight: d => d.getHours() >= 22 || d.getHours() < 6,
      source: 'Mexico City taxi: official street taxi tariff in 2026 (8.74 pesos start, 1.07 per 250 m or 45 seconds; more at night). Taxis from a rank (sitio) or called by phone cost more, and airport taxis sell fixed-price tickets.' },
    guadalajara: { cc: 'mx', name: 'Guadalajara', center: [20.6767, -103.3475], radius: 25, tz: 'America/Mexico_City', ticket: 14, ticketOfficial: 'Bus or light rail, 14 pesos since April 2026. Less with some cards.' },
    monterrey: { cc: 'mx', name: 'Monterrey', center: [25.6714, -100.3095], radius: 28, tz: 'America/Monterrey' }
  };

  const scale = (t, k) => ({ base: t.base * k, perKm: (t.perKm || 0) * k, perMin: t.perMin * k, ...(t.steps && { steps: t.steps.map(([km, r]) => [km, r * k]) }) });

  const roundish = v => v > 50 ? Math.round(v / 10) * 10 : v > 3 ? Math.round(v) : Math.round(v * 20) / 20; // no false precision in estimates

  function build(cc, area) {
    const [name, currency, tz, [lat, lng, zoom], rate, ticket, countryApps, o = {}] = COUNTRIES[cc];
    const a = area || {};
    const own = !!a.taxi;                                  // the city has its own taxi rates
    const base = Array.isArray(rate) ? { base: rate[0], perKm: rate[1], perMin: rate[2], minimum: o.minimum } : rate;
    const taxi = { minimum: 0, booking: 0, ...(own ? a.taxi : base) };
    const official = own ? !!a.official : !!o.official;
    const apps = a.apps || (area ? countryApps : countryApps.replace('f', ''));
    const cur = currencyInfo(currency);
    const rates = official ? 'official' : 'sample';

    const products = [apps.includes('f')
      ? { id: 'freenowtaxi', provider: 'freenow', name: 'FREENOW Taxi', rates, taxi: true, surge: false, ...taxi }
      : { id: 'taxi', provider: 'taxi', name: 'Local taxi', rates, taxi: true, surge: false, ...taxi }];
    const app = (provider, id, label) => {
      const set = (a.appRates || o.appRates || {})[provider];
      if (set) products.push({ id, provider, name: label, rates: 'sample', surge: true, booking: 0, ...set });
      else if (o.taxiApps) products.push({ ...products[0], id: provider + 'taxi', provider, name: label + ' Taxi', rates: 'sample' });
      else {
        const k = (a.level || {})[provider] || APP_LEVEL[provider], t = scale(taxi, k);
        const first = taxi.steps ? taxi.steps[0][1] : taxi.perKm;
        products.push({ id, provider, name: label, rates: 'sample', surge: true, booking: 0, ...t, minimum: Math.max(taxi.minimum || 0, taxi.base + first * 2) * k });
      }
    };
    if (apps.includes('u')) app('uber', 'uberx', 'UberX');
    if (apps.includes('b')) app('bolt', 'bolt', 'Bolt');
    if (apps.includes('l')) app('lyft', 'lyft', 'Lyft');
    if (apps.includes('d')) app('didi', 'didi', 'DiDi');
    for (const p of products) if (p.id === 'ubertaxi') p.name = 'Uber Taxi';

    const fare = a.ticket ?? ticket;
    const place = area ? a.name : name;
    const estimateNote = `${name}: typical taxi prices for the whole country, not a published tariff, so they can be well off in some towns.`;
    return {
      name: area ? a.name : name, cc, country: !area, units: o.units || 'km', currency, tz: a.tz || tz,
      center: area ? a.center : [lat, lng], zoom: area ? 13 : zoom, radius: a.radius || 0,
      trafficFactor: 1.2,
      isNight: a.isNight || (!own && o.isNight) || (() => false), nightLabel: a.nightLabel,
      source: (a.source || o.source || estimateNote) + (products.length > 1 ? ' Not every app covers every town.' : ''),
      products,
      transit: { name: 'Public transport', rates: a.ticketOfficial ? 'official' : 'sample', fare: () => fare,
        note: a.ticketOfficial || o.ticketNote || `Typical price of a single ticket in ${place}. Check with the local transport company.` },
      micromobility: { rates: 'sample', unlock: roundish(cur.perEuro), perMin: roundish(.27 * cur.perEuro) },
      fixedFares: a.fixedFares
    };
  }

  // The three cities written out in providers.js
  Object.assign(CITIES.madrid, { cc: 'es', tz: 'Europe/Madrid', radius: 25 });
  Object.assign(CITIES.barcelona, { cc: 'es', tz: 'Europe/Madrid', radius: 22 });
  Object.assign(CITIES.lisbon, { cc: 'pt', tz: 'Europe/Lisbon', radius: 20 });

  for (const [key, area] of Object.entries(AREAS)) CITIES[key] = build(area.cc, area);
  for (const cc of Object.keys(COUNTRIES)) CITIES[cc] = build(cc);

  /** Country code as used here ('GB' -> 'gb', the Vatican -> 'it'), or null when it isn't covered. */
  window.coveredCountry = cc => { const c = String(cc || '').toLowerCase(); const k = ALIAS[c] || c; return COUNTRIES[k] ? k : null; };

  /**
   * Which entry of CITIES prices a pickup at this spot: a listed city nearby, else its country.
   * cc is the country code from the address lookup, if known. Without it only listed cities can
   * be recognised for sure, so the result says whether it's a guess. key is null outside Europe, the US and Mexico.
   */
  window.regionFor = function (lat, lng, cc) {
    const known = cc ? coveredCountry(cc) : null;
    if (cc && !known) return { key: null, guess: false };
    let best = null, near = null;
    for (const [key, c] of Object.entries(CITIES)) {
      if (known && c.cc !== known) continue;
      const km = kmBetween([lat, lng], c.center);
      if (!c.country && km <= c.radius && (!best || km < best.km)) best = { key, km };
      if (!near || km < near.km) near = { key: c.cc, km };
    }
    if (best) return { key: best.key, guess: !known };
    if (known) return { key: known, guess: false };
    return { key: near && near.km < 900 ? near.key : null, guess: true };
  };

  /** Best starting place for a phone's time zone, so a first visit doesn't always open on Madrid. */
  window.regionForTimeZone = function (tz) {
    const all = Object.entries(CITIES);
    if (/^America\/(Cancun|Merida|Chihuahua|Ciudad_Juarez|Ojinaga|Mazatlan|Bahia_Banderas|Hermosillo|Matamoros|Tijuana|Ensenada|Santa_Isabel)$|^Mexico\//.test(tz)) return 'mx';
    return (all.find(([, c]) => !c.country && c.tz === tz) || all.find(([, c]) => c.tz === tz) || (/^(America|US)\/|^Pacific\/Honolulu/.test(tz) ? ['us'] : ['madrid']))[0];
  };
  window.COUNTRY_NAMES = Object.fromEntries(Object.entries(COUNTRIES).map(([cc, c]) => [cc, c[0]]));
}
