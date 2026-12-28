/*
 * Fare tables, cities and app links.
 *
 * Every product says where its rates come from:
 *   rates: 'official'  published regulated taxi tariff (see `source` on the city)
 *   rates: 'sample'    rough estimate, tagged so in the app
 *
 * This file has the app links, the fare maths and three hand-written cities. js/regions.js adds
 * the rest of Europe, the United States and Mexico.
 *
 * How an estimate is built:
 *   fare = max(minimum, base + perKm * km + perMin * minutes) + booking
 *   then multiplied by a demand range (surge for app rides, traffic for meters).
 *   A fixed fare (e.g. Madrid airport) replaces all of that when it applies.
 */

window.PROVIDERS = {
  uber: {
    name: 'Uber',
    color: '#000000',
    // Official Uber universal link: opens the Uber app (or m.uber.com) with
    // pickup and destination already filled in.
    link: (a, b) => 'https://m.uber.com/ul/?action=setPickup' +
      `&pickup[latitude]=${a.lat}&pickup[longitude]=${a.lng}` +
      `&pickup[formatted_address]=${encodeURIComponent(a.label)}` +
      `&dropoff[latitude]=${b.lat}&dropoff[longitude]=${b.lng}` +
      `&dropoff[formatted_address]=${encodeURIComponent(b.label)}` +
      // Attribution for Uber's affiliate programme, set in js/config.js
      (window.FARECHECK_CONFIG?.uberClientId ? `&client_id=${encodeURIComponent(window.FARECHECK_CONFIG.uberClientId)}` : ''),
    prefills: true
  },
  // No public trip-prefill link is documented for these. The app copies the
  // destination so the rider can paste it. Replace once you have a partner link.
  bolt:    { name: 'Bolt',    color: '#2a9d5c', link: () => 'https://bolt.eu/', prefills: false },
  cabify:  { name: 'Cabify',  color: '#7145d6', link: () => 'https://cabify.com/', prefills: false },
  freenow: { name: 'FREENOW', color: '#c8102e', link: () => 'https://www.free-now.com/', prefills: false },
  didi:    { name: 'DiDi',    color: '#ff7a1a', link: () => 'https://web.didiglobal.com/mx/', prefills: false },
  // Web link format from Lyft's own open-source SDK (LyftDeepLink.swift).
  lyft: {
    name: 'Lyft', color: '#d6006e', prefills: true,
    link: (a, b) => 'https://ride.lyft.com/u?id=lyft' +
      `&pickup[latitude]=${a.lat}&pickup[longitude]=${a.lng}&destination[latitude]=${b.lat}&destination[longitude]=${b.lng}`
  },
  // Ordinary taxis with no app of their own: search the map for taxi firms near the pickup.
  taxi: {
    name: 'Local taxi', color: '#8a6100', prefills: true, badge: 'T', cta: 'Find a taxi', ask: 'What did the taxi cost?',
    link: a => `https://www.google.com/maps/search/taxi/@${a.lat},${a.lng},14z`
  }
};

// Demand ranges. "surge" applies to app rides with dynamic pricing,
// "meter" to metered taxis (price moves with traffic, not demand).
window.DEMAND = {
  normal: { label: 'Normal',    surge: [1.00, 1.15], meter: [0.95, 1.10] },
  busy:   { label: 'Busy',      surge: [1.20, 1.60], meter: [1.00, 1.25] },
  peak:   { label: 'Very busy', surge: [1.60, 2.40], meter: [1.05, 1.35] }
};

const weekend = d => d.getDay() === 0 || d.getDay() === 6;

window.CITIES = {
  madrid: {
    name: 'Madrid',
    center: [40.4168, -3.7038],
    bbox: [-3.95, 40.28, -3.50, 40.58], // minLon, minLat, maxLon, maxLat for address search
    currency: 'EUR',
    trafficFactor: 1.2, // the router has no live traffic, so drive times are padded
    // Taxi Tarifa 2: 21:00-07:00 on weekdays, all day at weekends (public holidays not handled yet).
    isNight: d => d.getHours() >= 21 || d.getHours() < 7 || weekend(d),
    source: 'Madrid taxi: Ayuntamiento de Madrid 2026 tariffs (Tarifa 1: €2.55 + €1.40/km, €27/h; Tarifa 2: €3.20 + €1.60/km; airport flat fare €33, €34 from 1 January 2027).',
    products: [
      { id: 'uberx',       provider: 'uber',    name: 'UberX',        rates: 'sample', base: 1.20, perKm: 1.05, perMin: 0.20, booking: 0.90, minimum: 6.00, surge: true },
      { id: 'ubercomfort', provider: 'uber',    name: 'Uber Comfort', rates: 'sample', base: 1.50, perKm: 1.30, perMin: 0.25, booking: 0.90, minimum: 8.00, surge: true },
      { id: 'bolt',        provider: 'bolt',    name: 'Bolt',         rates: 'sample', base: 1.00, perKm: 0.95, perMin: 0.18, booking: 0.50, minimum: 5.00, surge: true },
      { id: 'boltcomfort', provider: 'bolt',    name: 'Bolt Comfort', rates: 'sample', base: 1.30, perKm: 1.20, perMin: 0.22, booking: 0.50, minimum: 7.00, surge: true },
      { id: 'cabify',      provider: 'cabify',  name: 'Cabify',       rates: 'sample', base: 0.00, perKm: 1.15, perMin: 0.18, booking: 0.00, minimum: 6.50, surge: true },
      // The meter charges per km while moving and €27/h only when crawling; perMin is a blended allowance for that.
      { id: 'freenowtaxi', provider: 'freenow', name: 'FREENOW Taxi', rates: 'official', taxi: true, base: 2.55, perKm: 1.40, perMin: 0.10, booking: 0, minimum: 0, surge: false,
        night: { base: 3.20, perKm: 1.60, perMin: 0.12 } }
    ],
    // Metro zone A single ticket: €1.50 up to 5 stations, +€0.10 per extra station, max €2.00 (CRTM 2026).
    // Stations are estimated from distance (about one every 0.85 km). EMT bus single: €1.50.
    transit: { name: 'Metro or bus', rates: 'official', fare: km => Math.min(2, 1.5 + Math.max(0, Math.ceil(km / 0.85) - 5) * 0.1),
      note: 'Metro single ticket, zone A (€1.50 to €2.00 by number of stations; bus €1.50). Airport stations add a supplement.' },
    micromobility: { rates: 'sample', unlock: 1.00, perMin: 0.30 },
    fixedFares: [{
      name: 'Airport flat fare',
      price: () => new Date() >= new Date(2027, 0, 1) ? 34 : 33, // €34 from 1 January 2027
      taxiOnly: true,
      // Barajas T1-T4, either direction, to/from anywhere inside the M-30 ring.
      zones: [
        { circle: [40.4893, -3.5810], radiusKm: 3.5 },
        // Approximate outline of the M-30. Good enough for a prototype; use an official boundary for launch.
        { polygon: [[40.4745, -3.6880], [40.4660, -3.6630], [40.4310, -3.6600], [40.4200, -3.6620], [40.3930, -3.6760],
                    [40.3880, -3.6950], [40.4120, -3.7230], [40.4320, -3.7240], [40.4470, -3.7230], [40.4590, -3.7140], [40.4730, -3.7010]] }
      ]
    }]
  },

  barcelona: {
    name: 'Barcelona',
    center: [41.3874, 2.1686],
    bbox: [1.95, 41.27, 2.30, 41.48],
    currency: 'EUR',
    trafficFactor: 1.2,
    // Taxi T-2: 20:00-08:00 on weekdays, all day at weekends (public holidays not handled yet).
    isNight: d => d.getHours() >= 20 || d.getHours() < 8 || weekend(d),
    source: 'Barcelona taxi: AMB / IMET 2026 tariffs (start €2.80, T-1 €1.35/km, T-2 €1.66/km, waiting €27.75/h). Airport and other supplements not included yet.',
    products: [
      { id: 'freenowtaxi', provider: 'freenow', name: 'FREENOW Taxi', rates: 'official', taxi: true, base: 2.80, perKm: 1.35, perMin: 0.10, booking: 0, minimum: 0, surge: false,
        night: { base: 2.80, perKm: 1.66, perMin: 0.12 } },
      { id: 'ubertaxi',    provider: 'uber',    name: 'Uber Taxi',    rates: 'sample', taxi: true, base: 2.80, perKm: 1.35, perMin: 0.10, booking: 0.50, minimum: 0, surge: false,
        night: { base: 2.80, perKm: 1.66, perMin: 0.12 } },
      { id: 'cabify',      provider: 'cabify',  name: 'Cabify',       rates: 'sample', base: 0.00, perKm: 1.20, perMin: 0.20, booking: 0.00, minimum: 7.00, surge: true }
    ],
    transit: { name: 'Metro or bus', rates: 'official', fare: () => 2.90,
      note: 'TMB single ticket €2.90 (2026), one journey, no transfers outside the metro. Airport ticket costs more.' },
    micromobility: { rates: 'sample', unlock: 1.00, perMin: 0.30 }
  },

  lisbon: {
    name: 'Lisbon',
    center: [38.7223, -9.1393],
    bbox: [-9.25, 38.68, -9.08, 38.80],
    currency: 'EUR',
    trafficFactor: 1.2,
    isNight: () => false, // night and holiday prices of the new tariff not added yet
    source: 'Lisbon taxi: new national tariff for 2027 (€2.05 start, €0.60/km and €0.37/min, 7:00–22:00). Taxis have until 21 January 2027 to change their meters. Night, holiday and airport prices are higher and not included yet.',
    products: [
      { id: 'uberx',       provider: 'uber',    name: 'UberX',        rates: 'sample', base: 1.00, perKm: 0.80, perMin: 0.15, booking: 0.50, minimum: 4.00, surge: true },
      { id: 'bolt',        provider: 'bolt',    name: 'Bolt',         rates: 'sample', base: 0.90, perKm: 0.70, perMin: 0.14, booking: 0.40, minimum: 3.50, surge: true },
      { id: 'taxi',        provider: 'taxi',    name: 'Local taxi',   rates: 'official', taxi: true, base: 2.05, perKm: 0.60, perMin: 0.37, booking: 0, minimum: 0, surge: false }
    ],
    transit: { name: 'Metro or bus', rates: 'official', fare: () => 1.90,
      note: 'Carris/Metro single ticket €1.90 (2026), 60 minutes. €1.72 with Navegante zapping.' },
    micromobility: { rates: 'sample', unlock: 1.00, perMin: 0.25 }
  }
};

// ---- Geometry helpers for fixed-fare zones ----
function kmBetween(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function inPolygon([lat, lng], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inZone(pt, z) {
  return z.circle ? kmBetween(pt, z.circle) <= z.radiusKm : inPolygon(pt, z.polygon);
}
/** The fixed fare that applies to this trip and product, if any (works in either direction). */
function fixedFareFor(city, product, a, b) {
  const A = [a.lat, a.lng], B = [b.lat, b.lng];
  return (city.fixedFares || []).find(f => (!f.taxiOnly || product.taxi) &&
    ((inZone(A, f.zones[0]) && inZone(B, f.zones[1])) || (inZone(A, f.zones[1]) && inZone(B, f.zones[0]))));
}

/** Distance part of a fare. steps: [[up to km, rate], ...] is for meters whose price per km changes along the way. */
function distanceFare(r, km) {
  if (!r.steps) return r.perKm * km;
  let sum = 0, from = 0;
  for (const [to, rate] of r.steps) {
    if (km > from) sum += (Math.min(km, to) - from) * rate;
    from = to;
  }
  return sum;
}

/** The same moment on the clock of the place where the ride is, for night tariffs. */
function localTime(when, tz) {
  if (!tz) return when;
  try { return new Date(when.toLocaleString('en-US', { timeZone: tz })); } catch { return when; }
}

/**
 * Estimate for one product. Returns { low, high, mid, base, night, fixed } in the city's currency.
 * `trip` is { km, min, pickup, dropoff }.
 * `factor` corrects the rate card using rider price reports (1 = no correction).
 * `base` is the fare before demand and correction: what price reports are compared against.
 */
window.estimateFare = function (city, product, trip, demandKey, when, factor = 1) {
  const fixed = trip.pickup && trip.dropoff ? fixedFareFor(city, product, trip.pickup, trip.dropoff) : null;
  const local = localTime(when, city.tz);
  if (fixed) {
    const price = typeof fixed.price === 'function' ? fixed.price(local) : fixed.price;
    return { low: price, high: price, mid: price, base: price, night: false, fixed: fixed.name };
  }

  const r = (!product.surge && product.night && city.isNight(local)) ? { ...product, ...product.night } : product;
  const base = Math.max(r.minimum || 0, r.base + distanceFare(r, trip.km) + r.perMin * trip.min) + (r.booking || 0);
  const ride = base * factor;
  const [lo, hi] = DEMAND[demandKey][product.surge ? 'surge' : 'meter'];
  return { low: ride * lo, high: ride * hi, mid: ride * (lo + hi) / 2, base, night: r !== product, fixed: null };
};

/**
 * Turns price reports into a correction per product: the median of (price paid / base estimate).
 * reports: [{ product, ratio }]. Returns { productId: { factor, n } } for products with at least `minN` reports.
 * Ratios outside 0.3-4 are ignored as typos or wrong trips.
 */
window.calibrate = function (reports, minN) {
  const by = {};
  for (const r of reports) if (r.ratio >= 0.3 && r.ratio <= 4) (by[r.product] = by[r.product] || []).push(r.ratio);
  const out = {};
  for (const [id, xs] of Object.entries(by)) {
    if (xs.length < minN) continue;
    xs.sort((a, b) => a - b);
    const m = xs.length >> 1;
    out[id] = { factor: xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2, n: xs.length };
  }
  return out;
};
