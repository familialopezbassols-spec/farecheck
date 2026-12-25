/*
 * Copies the web app into www/, the folder Capacitor packs into the iOS and Android apps.
 * Leaflet is bundled locally so the app shell never depends on a CDN.
 * Run: npm run build   (or npm run sync, which also copies www/ into the native projects)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const FILES = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['js', 'icons'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of DIRS) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });

// Local copy of Leaflet (JS, CSS and its control images)
const leaflet = path.join(ROOT, 'node_modules', 'leaflet', 'dist');
fs.cpSync(leaflet, path.join(OUT, 'vendor', 'leaflet'), {
  recursive: true,
  filter: src => !src.endsWith('.map') && !src.includes('-src')
});

let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const before = html;
html = html.replace(/https:\/\/unpkg\.com\/leaflet@[\d.]+\/dist\//g, 'vendor/leaflet/');
if (html === before) throw new Error('Leaflet CDN links not found in index.html; update scripts/build-web.js');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

console.log('Built www/ for Capacitor');
