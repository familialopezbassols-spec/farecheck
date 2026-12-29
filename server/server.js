/*
 * Optional server for live prices. Needs Node.js 18+ and has no other dependencies.
 *
 *   node server/server.js            -> http://localhost:8080
 *
 * It serves the app and answers POST /api/quotes. To use it, set quotesApi: '/api/quotes'
 * in js/config.js. Partner API keys live here as environment variables, never in the web page.
 *
 * Request:  { city, pickup: {lat,lng,label}, dropoff: {lat,lng,label}, products: ['uberx', ...] }
 * Response: { quotes: { uberx: { low: 12.4, high: 12.4, currency: 'EUR' }, ... } }
 * Products left out of `quotes` keep the app's own estimate.
 *
 * It also collects anonymous "What did it cost?" price reports (set apiBase in js/config.js):
 *   POST /api/reports      { city, product, price, base, km, min, demand, hour, weekday }
 *   GET  /api/calibration?city=madrid  -> { products: { uberx: { factor: 1.12, n: 23 } } }
 *   POST /api/ratings      { city, provider, safety, comfort }  (1 to 5 stars)
 *   GET  /api/ratings?city=madrid      -> { providers: { uber: { safety: 4.2, comfort: 3.9, n: 31 } } }
 * Reports are stored in server/data/reports.jsonl (one JSON object per line). They contain no
 * addresses, coordinates, IP addresses or device IDs. For a big launch, move them to a real database.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = process.env.PORT || 8080;

// ---- Price reports ----
const DATA_DIR = process.env.FARECHECK_DATA_DIR || path.join(__dirname, 'data');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.jsonl');
const MIN_REPORTS = Number(process.env.MIN_REPORTS || 5); // reports needed before a product is corrected
const WINDOW_DAYS = 60;                                  // only recent reports count
const ID = /^[a-z0-9]{2,24}$/;

let reports = [];
try { reports = fs.readFileSync(REPORTS_FILE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { /* no reports yet */ }

const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
function cleanReport(r) {
  if (!r || !ID.test(r.city) || !ID.test(r.product)) return null;
  if (!num(r.price, 0.5, 5e5) || !num(r.base, 0.5, 5e5) || !num(r.km, 0.05, 600) || !num(r.min, 0.5, 600)) return null;
  // Prices are in the local currency (a taxi can be 6 euros or 6,000 forints), so the real check is the ratio.
  const ratio = r.price / r.base;
  if (ratio < 0.3 || ratio > 4) return null; // almost certainly a typo or a different trip
  return {
    city: r.city, product: r.product, price: Math.round(r.price * 100) / 100, base: Math.round(r.base * 100) / 100,
    ratio: Math.round(ratio * 1000) / 1000, km: Math.round(r.km * 10) / 10, min: Math.round(r.min),
    demand: ['normal', 'busy', 'peak'].includes(r.demand) ? r.demand : 'normal',
    hour: num(r.hour, 0, 23) ? r.hour : null, weekday: num(r.weekday, 0, 6) ? r.weekday : null,
    at: Date.now()
  };
}

function calibration(city) {
  const since = Date.now() - WINDOW_DAYS * 864e5;
  const by = {};
  for (const r of reports) if (r.city === city && r.at >= since) (by[r.product] = by[r.product] || []).push(r.ratio);
  const products = {};
  for (const [id, xs] of Object.entries(by)) {
    if (xs.length < MIN_REPORTS) continue;
    xs.sort((a, b) => a - b);
    const m = xs.length >> 1;
    products[id] = { factor: Math.round((xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2) * 1000) / 1000, n: xs.length };
  }
  return { city, products, minReports: MIN_REPORTS };
}

// ---- Safety and comfort ratings ----
const PROVIDERS = ['uber', 'bolt', 'cabify', 'freenow', 'lyft', 'didi', 'taxi'];
const RATINGS_FILE = path.join(DATA_DIR, 'ratings.jsonl');
let ratings = [];
try { ratings = fs.readFileSync(RATINGS_FILE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { /* no ratings yet */ }
/** Average stars per company in a city over the last year, once enough riders have rated it. */
function averages(city) {
  const since = Date.now() - 365 * 864e5, out = {};
  for (const provider of PROVIDERS) {
    const xs = ratings.filter(r => r.city === city && r.provider === provider && r.at >= since);
    const avg = k => Math.round(xs.reduce((s, r) => s + r[k], 0) / xs.length * 10) / 10;
    if (xs.length >= MIN_REPORTS) out[provider] = { safety: avg('safety'), comfort: avg('comfort'), n: xs.length };
  }
  return out;
}

// Simple abuse guard: at most 30 reports per hour from one address (kept in memory only, never stored).
const hits = new Map();
function tooMany(ip, max = 30) {
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  recent.push(now); hits.set(ip, recent);
  return recent.length > max;
}

// One adapter per company. Each returns { productId: { low, high, currency } } or {} if not configured.
const adapters = [
  require('./adapters/uber'),
  require('./adapters/example')
];

// Behind a hosting company's proxy every visitor seems to have the proxy's address; set TRUST_PROXY=1 there.
const ipOf = req => (process.env.TRUST_PROXY === '1' && (req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;

// ---- Credits (only used when creditsApi is set in js/config.js) ----
const ADS = require('../js/ads');
const credits = require('./credits')({ dataDir: DATA_DIR });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml' };

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', c => { parts.push(c); size += c.length; if (size > 1e6) req.destroy(); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject); req.on('close', () => reject(new Error('closed')));
  });
}
const readJson = async req => JSON.parse(await readRaw(req));

const validPoint = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  // One bad request must never stop the server.
  handle(req, res).catch(e => { if (!e.status) console.error(e); if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong. Try again.', ...e.extra }); });
}).listen(PORT, () => console.log(`Farecheck running at http://localhost:${PORT}`));

async function handle(req, res) {
  // The phone apps call the API from capacitor://localhost or https://localhost, so allow cross-origin calls.
  // These endpoints use no cookies or logins.
  if (req.url.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }

  // Counts taps on ads and ride buttons, so companies can be shown (and charged for) the riders sent to them.
  // Only what was tapped, the city and the time. No address, location or device.
  if (req.method === 'POST' && req.url === '/api/clicks') {
    if (tooMany('click ' + ipOf(req), 120)) return send(res, 429, { error: 'Too many' });
    let c; try { c = await readJson(req); } catch { c = null; }
    const known = c && ID.test(c.id) && ID.test(c.city) && (c.kind === 'ride' || (c.kind === 'ad' && ADS.ADS.some(a => a.id === c.id)));
    if (!known) return send(res, 400, { error: 'Not valid' });
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFile(path.join(DATA_DIR, 'clicks.jsonl'), JSON.stringify({ kind: c.kind, id: c.id, city: c.city, at: Date.now() }) + '\n', () => { });
    return send(res, 200, { ok: true });
  }

  if (/^\/api\/(credits|stripe)\b/.test(req.url)) {
    const out = await credits(req, { ip: ipOf(req), raw: () => readRaw(req) });
    return out ? send(res, 200, out) : send(res, 404, { error: 'Not found' });
  }

  if (req.method === 'POST' && req.url === '/api/reports') {
    if (tooMany(ipOf(req))) return send(res, 429, { error: 'Too many reports, try later' });
    let r;
    try { r = cleanReport(await readJson(req)); } catch { r = null; }
    if (!r) return send(res, 400, { error: 'Report not valid' });
    reports.push(r);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFile(REPORTS_FILE, JSON.stringify(r) + '\n', () => { });
    return send(res, 200, { ok: true, calibration: calibration(r.city).products[r.product] || null });
  }

  if (req.method === 'GET' && req.url.startsWith('/api/calibration')) {
    const city = new URL(req.url, 'http://x').searchParams.get('city') || '';
    if (!ID.test(city)) return send(res, 400, { error: 'Unknown city' });
    return send(res, 200, calibration(city));
  }

  // Safety and comfort stars from riders. Kept: city, company, the two scores and the time.
  if (req.method === 'POST' && req.url === '/api/ratings') {
    let r; try { r = await readJson(req); } catch { r = null; }
    const star = v => Number.isInteger(v) && v >= 1 && v <= 5;
    if (!r || !ID.test(r.city) || !PROVIDERS.includes(r.provider) || !star(r.safety) || !star(r.comfort)) return send(res, 400, { error: 'Rating not valid' });
    if (tooMany(`rate ${ipOf(req)} ${r.city} ${r.provider}`, 3)) return send(res, 429, { error: 'Too many ratings, try later' });
    r = { city: r.city, provider: r.provider, safety: r.safety, comfort: r.comfort, at: Date.now() };
    ratings.push(r);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFile(RATINGS_FILE, JSON.stringify(r) + '\n', () => { });
    return send(res, 200, { ok: true });
  }
  if (req.method === 'GET' && req.url.startsWith('/api/ratings')) {
    const city = new URL(req.url, 'http://x').searchParams.get('city') || '';
    if (!ID.test(city)) return send(res, 400, { error: 'Unknown city' });
    return send(res, 200, { city, providers: averages(city), minRatings: MIN_REPORTS });
  }

  if (req.method === 'POST' && req.url === '/api/quotes') {
    try {
      const trip = await readJson(req);
      if (!validPoint(trip.pickup) || !validPoint(trip.dropoff)) throw new Error('bad points');
      // Ask every company at once; one failing doesn't stop the others.
      const results = await Promise.allSettled(adapters.map(a => a.quote(trip)));
      const quotes = Object.assign({}, ...results.filter(r => r.status === 'fulfilled').map(r => r.value));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ quotes }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Send city, pickup {lat,lng} and dropoff {lat,lng}' }));
    }
  }

  // Static files: only the web app itself, never the server's data, its code or the git history.
  let urlPath; try { urlPath = decodeURIComponent(req.url.split('?')[0]); } catch { return send(res, 400, { error: 'Bad address' }); }
  const file = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!/^(index\.html|styles\.css|sw\.js|manifest\.webmanifest|(js|icons|vendor|fonts)\/.+|store\/privacy-policy\.html)$/.test(path.relative(ROOT, file).split(path.sep).join('/'))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}
