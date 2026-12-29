/*
 * Builds demo/: a preview of the app that runs with no outside map services, for hosts
 * such as Claude pages that block them. Built-in place list instead of address search,
 * estimated routes instead of street routing, no street map. Prices work as in the app.
 * Run: node scripts/build-demo.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'demo');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
for (const f of ['providers.js', 'regions.js', 'rides.js', 'landmarks.js', 'doodles.js', 'places.js', 'bikes.js', 'apps.js', 'maps.js', 'demo.js', 'ads.js', 'credits.js', 'app.js']) fs.copyFileSync(path.join(ROOT, 'js', f), path.join(OUT, 'js', f));
for (const d of ['vendor', 'fonts']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'icons', 'icon-192.png'), path.join(OUT, 'icons', 'icon-192.png'));

fs.writeFileSync(path.join(OUT, 'styles.css'), fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8') + `
/* demo build */
.demo-note{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:var(--field);font-size:14px;line-height:1.45;color:var(--soft)}
#locate{display:none} /* location is blocked where the demo is hosted */
.demo-note b{color:var(--ink)}
#map{background:light-dark(#e8eef0,#1b2428)}
.leaflet-tooltip.demo-label{background:none;border:0;box-shadow:none;padding:0;font:500 11px/1.2 Barlow,system-ui,sans-serif;color:light-dark(#33454c,#b9c7cc)}
.leaflet-tooltip.demo-label::before{display:none}
`);

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const rep = (from, to) => { if (!html.includes(from)) throw new Error('Not found in index.html: ' + from); html = html.replace(from, to); };
rep(/<title>[^<]*<\/title>/.exec(html)[0], `<title>Farecheck demo</title>
<meta name="claude:search" content="A demo of Farecheck, a free app that compares the price and time of taxis, ride apps, metro or bus, scooters, cycling and walking for one trip in Europe or the United States. Pick a pickup and destination from well-known places and compare every way to get there, cheapest first, with buttons that open each ride app. White, black and taxi-yellow map-and-panel layout, like a ride price comparison app.">`);
rep('<link rel="manifest" href="manifest.webmanifest">\n', '');
rep('<link rel="apple-touch-icon" href="icons/icon-192.png">\n', '');
rep('<form id="trip"', `<p class="demo-note"><b>Demo.</b> Search the built-in list of well-known places (try "Sol", "Louvre", "Big Ben" or "Times Square"), or tap the map. Street map, address search and street routes are switched off here, so trip distances are estimated. Prices are worked out as in the app.</p>

    <form id="trip"`);
rep('<script src="js/config.js"></script>', '<script>window.FARECHECK_CONFIG = { demo: true };</script>');
rep('<script src="js/maps.js"></script>', '<script src="js/maps.js"></script>\n<script src="js/demo.js"></script>');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('Built demo/');
