/*
 * Makes framed store screenshots: a caption band on top and the app below.
 *
 *   npm run build, then:
 *   node scripts/make-screenshots.js          real map and services (run on a computer with internet)
 *   node scripts/make-screenshots.js --mock   stand-in data, no street map (for drafts)
 *   node scripts/make-screenshots.js --mock-search   real map and routes, for when the free address search is down
 *
 * Output: store/screenshots/iphone-6.9/*.png (1320x2868, App Store)
 *         store/screenshots/android/*.png    (1080x1920, Google Play)
 * Needs Playwright: npm i -D playwright && npx playwright install chromium
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const MOCK = process.argv.includes('--mock');
const MOCK_SEARCH = process.argv.includes('--mock-search'); // real map and routes, stand-in address search
const APP = 'file://' + path.join(ROOT, 'www', 'index.html'); // the packed app: run `npm run build` first
if (!fs.existsSync(path.join(ROOT, 'www', 'index.html'))) { console.error('Run `npm run build` first.'); process.exit(1); }

const TARGETS = [
  { dir: 'iphone-6.9', W: 1320, H: 2868, phone: { width: 440, height: 956 } },
  { dir: 'android', W: 1080, H: 1920, phone: { width: 412, height: 915 } }
];

// Trips used in the screenshots (Madrid). Search words must find the place in the address search.
const SOL = ['pickup', 'Puerta del Sol'];
const BERNABEU = ['dropoff', 'Estadio Santiago Bernabéu'];
const AIRPORT = ['dropoff', 'Aeropuerto Madrid-Barajas T4'];

const SCENES = [
  { file: '1-ways.png', caption: 'Every way to get there,<br>with the price', trip: [SOL, BERNABEU], show: '.section' },
  { file: '2-rides.png', caption: 'Uber, Bolt, Cabify, FREENOW:<br>cheapest first', trip: [SOL, BERNABEU], show: '#results' },
  { file: '3-bike.png', caption: 'Tap bike, metro or walk<br>to see the route', trip: [SOL, BERNABEU], mode: 'bike', show: 'top' },
  { file: '4-airport.png', caption: 'Airport flat fares<br>built in', trip: [SOL, AIRPORT], show: '#results' }
];

// ---- stand-in data for --mock ----
const PLACES = [
  { name: 'Puerta del Sol', city: 'Madrid', district: 'Centro', lat: 40.41694, lng: -3.70358 },
  { name: 'Estadio Santiago Bernabéu', city: 'Madrid', district: 'Chamartín', lat: 40.45306, lng: -3.68835 },
  { name: 'Aeropuerto Madrid-Barajas T4', city: 'Madrid', district: 'Barajas', lat: 40.4915, lng: -3.5935 }
];
async function mock(pg) {
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('file://') || u.includes('unpkg.com') || u.includes('fonts.g')) return r.continue();
    if (u.includes('photon.komoot.io/api')) {
      const q = new URL(u).searchParams.get('q').toLowerCase();
      return r.fulfill({ json: { features: PLACES.filter(p => p.name.toLowerCase().includes(q.slice(0, 6))).map(p => ({ geometry: { coordinates: [p.lng, p.lat] }, properties: p })) } });
    }
    if (MOCK_SEARCH) return r.continue();
    if (u.includes('/route/v1/')) {
      const [a, b] = u.split('/driving/')[1].split('?')[0].split(';').map(s => s.split(',').map(Number));
      const km = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.3) * 85;
      const prof = u.includes('foot') ? [1.15, 4.8] : u.includes('bike') ? [1.2, 15] : [1.3, 24];
      const mid = [(a[0] + b[0]) / 2 + (u.includes('foot') ? -0.004 : u.includes('bike') ? -0.002 : 0.003), (a[1] + b[1]) / 2];
      return r.fulfill({ json: { code: 'Ok', routes: [{ distance: km * prof[0] * 1000, duration: km * prof[0] / prof[1] * 3600, geometry: { coordinates: [a, mid, b] } }] } });
    }
    return r.abort();
  });
}

async function shoot(browser, t, scene) {
  const ctx = await browser.newContext({ viewport: t.phone, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  if (MOCK || MOCK_SEARCH) await mock(pg);
  await pg.goto(APP);
  await pg.waitForSelector('.leaflet-container');
  for (const [role, q] of scene.trip) {
    await pg.fill('#' + role, q);
    const li = pg.locator(`#${role}-list li:not(:has(.tag))`).first();
    await li.waitFor({ timeout: 15000 });
    await li.click();
  }
  await pg.waitForSelector('.ride', { timeout: 20000 });
  if (scene.mode) await pg.click(`.mode[data-mode=${scene.mode}]`);
  await pg.evaluate(() => document.activeElement?.blur());
  await pg.waitForTimeout(MOCK ? 800 : 3000); // real map tiles need time to load
  if (scene.show !== 'top') await pg.evaluate(sel => { document.querySelector(sel).scrollIntoView({ block: 'start' }); window.scrollBy(0, -56); }, scene.show);
  await pg.waitForTimeout(300);
  const png = await pg.screenshot();
  await ctx.close();
  return png;
}

async function frame(browser, t, scene, png) {
  const pg = await browser.newPage({ viewport: { width: t.W, height: t.H } });
  const band = Math.round(t.H * 0.17), pad = Math.round(t.W * 0.07);
  const shotW = t.W - pad * 2, shotH = Math.round(shotW * t.phone.height / t.phone.width);
  await pg.setContent(`<html><body style="margin:0">
    <div style="width:${t.W}px;height:${t.H}px;background:#ffcc00;position:relative;overflow:hidden;font-family:Inter,system-ui,sans-serif">
      <div style="height:${band}px;display:grid;place-items:center;text-align:center;color:#15171a;font-weight:700;font-size:${Math.round(t.W * 0.058)}px;line-height:1.15;padding:0 ${pad}px">${scene.caption}</div>
      <img src="data:image/png;base64,${png.toString('base64')}" style="position:absolute;left:${pad}px;top:${band}px;width:${shotW}px;height:${shotH}px;border-radius:${Math.round(t.W * 0.05)}px;box-shadow:0 20px 60px rgb(0 0 0/.35)">
    </div></body></html>`);
  const out = path.join(ROOT, 'store', 'screenshots', t.dir, scene.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await pg.screenshot({ path: out });
  await pg.close();
  console.log('wrote', path.relative(ROOT, out));
}

(async () => {
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY && !MOCK ? { server: process.env.HTTPS_PROXY } : undefined });
  for (const s of SCENES) await Promise.all(TARGETS.map(async t => frame(browser, t, s, await shoot(browser, t, s))));
  await browser.close();
})();
