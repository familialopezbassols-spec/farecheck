/*
 * Service worker: keeps the app's own files cached so it opens instantly and works
 * on a bad connection. Maps, search, routes and live quotes always go to the network.
 * Bump VERSION whenever you deploy changes.
 */
const VERSION = 'farecheck-v22';
const SHELL = ['./', 'index.html', 'styles.css', 'js/config.js', 'js/providers.js', 'js/regions.js', 'js/rides.js', 'js/landmarks.js', 'js/doodles.js', 'js/places.js', 'js/bikes.js', 'js/apps.js', 'js/maps.js', 'js/ads.js', 'js/credits.js', 'js/app.js',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'fonts/fonts.css', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-latin-700-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first for the app's own files (so updates show up), cache when offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request))
  );
});
