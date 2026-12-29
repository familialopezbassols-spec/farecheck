/*
 * Map and location services, behind one small interface so the app can run on
 * either OpenStreetMap (free, default) or Google Maps (when a key is configured).
 *
 * Each backend provides:
 *   createMap(element, [lat, lng], zoom) -> view with setView, onClick, setMarker,
 *                                           removeMarker, drawRoute, clearRoute, center
 *   search(text, { center, near, signal }) -> [{ main, rest, label, lat, lng, cc } | { ..., resolve() }]
 *                                             anywhere in Europe, the US and Mexico; `near` favours places around `center`
 *   reverse(lat, lng)                      -> { label, cc } or null (cc: country code)
 *   route(a, b, mode)                      -> { km, min, coords: [[lat, lng]...], traffic, fare?, lines? }
 *                                             mode: 'drive' | 'walk' | 'bike' | 'transit'
 *   supportsTransit                        -> true if route() can do public transport
 */
window.MAPS = {};

// ---------------------------------------------------------------- OpenStreetMap
{
  const GEOCODER = 'https://photon.komoot.io'; // address search + reverse lookup
  // OSRM routers: car (no live traffic), and the FOSSGIS walking and cycling routers.
  const ROUTERS = {
    drive: 'https://router.project-osrm.org/route/v1/driving',
    walk: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
    bike: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving'
  };
  const TAXI = '<svg viewBox="0 0 26 26" width="34" height="34" aria-hidden="true"><rect x="7" y="2" width="12" height="22" rx="4.500" fill="#fc0" stroke="#15171a" stroke-width="1.800"/><path d="M9 9.500c2.500-1.300 5.500-1.300 8 0l-.8 2.500H9.800zM9.800 18.500h6.400l.8 2c-2.500.9-5.500.9-8 0z" fill="#15171a"/><rect x="10.500" y="13.800" width="5" height="2.600" rx=".8" fill="#fff" stroke="#15171a"/></svg>';
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  const BACKUP = 'https://nominatim.openstreetmap.org'; // OpenStreetMap's own search, used when Photon is down
  const getJson = async (url, ms, signal) => {
    const t = AbortSignal.timeout(ms);
    const res = await fetch(url, { signal: signal && AbortSignal.any ? AbortSignal.any([signal, t]) : signal || t });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  };
  let photonDownUntil = 0; // after a failed search, don't make the rider wait for it again for two minutes

  // Nominatim's address fields -> the shape fmt() reads
  const fromBackup = r => {
    const a = r.address || {};
    return { lat: +r.lat, lng: +r.lon, p: { name: r.name || '', street: a.road, housenumber: a.house_number, district: a.suburb || a.quarter,
      city: a.city || a.town || a.village || a.municipality, state: a.state, countrycode: a.country_code?.toUpperCase() } };
  };
  const toPlace = ({ lat, lng, p }) => {
    const { main, rest } = fmt(p), cc = p.countrycode;
    return { lat, lng, cc, main, rest: [rest, cc && COUNTRY_NAMES[coveredCountry(cc)]].filter(Boolean).join(', '), label: rest ? `${main}, ${rest}` : main };
  };
  const covered = x => !x.p.countrycode || coveredCountry(x.p.countrycode);

  function fmt(p) {
    const street = p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '';
    const main = p.name || street || p.city || 'Unnamed place';
    const rest = [p.name && street !== p.name ? street : '', p.district || p.locality, p.city, p.countrycode?.toUpperCase() === 'US' ? p.state : ''].filter((v, i, a) => v && v !== main && a.indexOf(v) === i);
    return { main, rest: rest.join(', ') };
  }

  MAPS.osm = {
    name: 'OpenStreetMap',
    supportsTransit: false, // no free public-transport router; the app estimates it

    async createMap(el, center, zoom, { tiles = true } = {}) {
      const map = L.map(el, { zoomControl: false }).setView(center, zoom);
      if (tiles) L.tileLayer(TILES, { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      const icon = role => L.divIcon({ className: 'pin ' + role, html: `${PINS[role]}<b>${PIN_NAMES[role]}</b>`, iconSize: [38, 47], iconAnchor: [19, 46] });
      L.control.zoom({ position: 'topright' }).addTo(map);
      const markers = {};
      let line = null;
      // Leaflet drops a move requested while a zoom is animating, so hold the newest one until it ends.
      // Our own moves aren't animated, so two in quick succession can't overwrite each other.
      let nextMove = null;
      map.on('zoomend', () => { const m = nextMove; nextMove = null; if (m) m(); });
      const move = fn => { if (map._animatingZoom) nextMove = fn; else fn(); };
      return {
        leaflet: map,
        setView: (c, z) => move(() => map.setView(c, z, { animate: false })),
        onClick: fn => map.on('click', e => fn(e.latlng.lat, e.latlng.lng)),
        setMarker(role, pt, onDrag) {
          if (markers[role]) return markers[role].setLatLng([pt.lat, pt.lng]);
          const m = L.marker([pt.lat, pt.lng], { icon: icon(role), draggable: true, title: PIN_NAMES[role] }).addTo(map);
          m.on('dragend', () => { const ll = m.getLatLng(); onDrag(ll.lat, ll.lng); });
          markers[role] = m;
        },
        removeMarker(role) { if (markers[role]) { map.removeLayer(markers[role]); delete markers[role]; } },
        drawRoute(coords, dashed, color = '#ffcc00', taxi = false) {
          this.clearRoute();
          // A dark edge under the colour, so the route reads on any street
          line = L.layerGroup([L.polyline(coords, { color: '#15171a', weight: 8, dashArray: dashed ? '1 12' : null }),
            L.polyline(coords, { color, weight: 4, dashArray: dashed ? '1 12' : null })]).addTo(map);
          const bounds = L.latLngBounds(coords);
          // Room above for the pins and their names
          move(() => map.fitBounds(bounds, { paddingTopLeft: [44, 84], paddingBottomRight: [68, 40], animate: false }));
          if (taxi && !dashed && !matchMedia('(prefers-reduced-motion:reduce)').matches) this.driveTaxi(coords);
        },
        // A little taxi, seen from above, drives the route once
        driveTaxi(coords) {
          const at = [0]; for (let i = 1; i < coords.length; i++) at.push(at[i - 1] + map.distance(coords[i - 1], coords[i]));
          const total = at[at.length - 1]; if (!total) return;
          const car = L.marker(coords[0], { interactive: false, keyboard: false, zIndexOffset: -500, icon: L.divIcon({ className: 'taxi', iconSize: [34, 34], html: TAXI }) }).addTo(line);
          const mine = line, ms = Math.min(6000, 2600 + total / 6), t0 = performance.now(); let i = 1, turn = null;
          const step = now => {
            if (line !== mine) return; // another route is being shown
            const x = Math.min(1, Math.max(0, now - t0) / ms), d = total * (x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2);
            while (i < coords.length - 1 && at[i] < d) i++;
            const a = coords[i - 1], b = coords[i], k = Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1));
            car.setLatLng([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
            const p = map.latLngToLayerPoint(a), q = map.latLngToLayerPoint(b), want = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
            turn = turn === null ? want : turn + ((want - turn + 540) % 360 - 180) * .3; // turns the short way, softly
            const el = car.getElement()?.firstElementChild; if (el) el.style.transform = `rotate(${turn}deg)`;
            if (x < 1) requestAnimationFrame(step); else mine.removeLayer(car);
          };
          requestAnimationFrame(step);
        },
        clearRoute() { if (line) { map.removeLayer(line); line = null; } },
        center() { const c = map.getCenter(); return { lat: c.lat, lng: c.lng }; }
      };
    },

    async search(q, { center, near, signal }) {
      // location_bias_scale: low favours places nearby, high favours well-known places anywhere.
      const url = `${GEOCODER}/api/?q=${encodeURIComponent(q)}&lat=${center.lat}&lon=${center.lng}&zoom=12&location_bias_scale=${near ? .2 : .5}&limit=15`;
      if (Date.now() < photonDownUntil) throw new Error('search is down');
      try {
        const j = await getJson(url, 4000, signal);
        return j.features.map(f => ({ lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], p: f.properties })).filter(covered).slice(0, 7).map(toPlace);
      } catch (e) { if (!signal?.aborted) photonDownUntil = Date.now() + 120e3; throw e; }
    },

    // Only for a search the rider asks for with a tap: Nominatim doesn't allow search-as-you-type.
    async searchBackup(q, { center }) {
      const box = [center.lng - 1, center.lat + 1, center.lng + 1, center.lat - 1].join(','); // favours nearby, doesn't limit
      const j = await getJson(`${BACKUP}/search?format=jsonv2&addressdetails=1&limit=10&viewbox=${box}&q=${encodeURIComponent(q)}`, 8000);
      return j.map(fromBackup).filter(covered).slice(0, 7).map(toPlace);
    },

    async reverse(lat, lng) {
      try {
        if (Date.now() < photonDownUntil) throw new Error('search is down');
        const j = await getJson(`${GEOCODER}/reverse?lat=${lat}&lon=${lng}`, 4000);
        const f = j.features && j.features[0];
        return f ? toPlace({ lat, lng, p: f.properties }) : null;
      } catch {
        try {
          const j = await getJson(`${BACKUP}/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lng}`, 4000);
          return j.error ? null : toPlace(fromBackup(j));
        } catch { return null; }
      }
    },

    async route(a, b, mode = 'drive') {
      if (!ROUTERS[mode]) throw new Error('No ' + mode + ' router');
      const url = `${ROUTERS[mode]}/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
      const j = await getJson(url, 9000);
      if (j.code !== 'Ok' || !j.routes.length) throw new Error('No route: ' + j.code);
      const r = j.routes[0];
      return { km: r.distance / 1000, min: r.duration / 60, coords: r.geometry.coordinates.map(([x, y]) => [y, x]), traffic: false };
    }
  };
}

// ---------------------------------------------------------------- Google Maps
{
  let key = '', mapId = '', token = null;

  // Google's encoded polyline format -> [[lat, lng], ...]
  function decodePolyline(str) {
    const out = [];
    let i = 0, lat = 0, lng = 0;
    while (i < str.length) {
      for (const k of [0, 1]) {
        let shift = 0, result = 0, b;
        do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
        const d = (result & 1) ? ~(result >> 1) : (result >> 1);
        if (k === 0) lat += d; else lng += d;
      }
      out.push([lat / 1e5, lng / 1e5]);
    }
    return out;
  }

  const ll = p => typeof p.lat === 'function' ? { lat: p.lat(), lng: p.lng() } : { lat: p.lat, lng: p.lng };

  MAPS.google = {
    name: 'Google Maps',
    supportsTransit: true,
    decodePolyline,

    load(apiKey, opts = {}) {
      key = apiKey; mapId = opts.mapId || 'DEMO_MAP_ID';
      if (window.google?.maps?.importLibrary) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Google Maps took too long to load')), 15000);
        window.__farecheckGoogleReady = () => { clearTimeout(timer); resolve(); };
        const s = document.createElement('script');
        s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__farecheckGoogleReady`;
        s.async = true;
        s.onerror = () => { clearTimeout(timer); reject(new Error('Google Maps script failed to load')); };
        document.head.appendChild(s);
      });
    },

    async createMap(el, center, zoom) {
      const { Map, Polyline } = await google.maps.importLibrary('maps');
      const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
      const { LatLngBounds } = await google.maps.importLibrary('core');
      const map = new Map(el, {
        center: { lat: center[0], lng: center[1] }, zoom, mapId,
        clickableIcons: false, streetViewControl: false, mapTypeControl: false, fullscreenControl: false
      });
      const markers = {};
      let line = null;
      const pinEl = role => { const d = document.createElement('div'); d.className = 'pin gpin ' + role; d.innerHTML = `${PINS[role]}<b>${PIN_NAMES[role]}</b>`; return d; };
      return {
        setView(c, z) { map.setCenter({ lat: c[0], lng: c[1] }); map.setZoom(z); },
        onClick: fn => map.addListener('click', e => e.latLng && fn(e.latLng.lat(), e.latLng.lng())),
        setMarker(role, pt, onDrag) {
          const position = { lat: pt.lat, lng: pt.lng };
          if (markers[role]) { markers[role].position = position; return; }
          const m = new AdvancedMarkerElement({ map, position, content: pinEl(role), gmpDraggable: true, title: PIN_NAMES[role] });
          m.addListener('dragend', () => { const p = ll(m.position); onDrag(p.lat, p.lng); });
          markers[role] = m;
        },
        removeMarker(role) { if (markers[role]) { markers[role].map = null; delete markers[role]; } },
        drawRoute(coords, dashed, color = '#ffcc00') {
          this.clearRoute();
          const path = coords.map(([lat, lng]) => ({ lat, lng }));
          line = new Polyline({
            path, map, strokeColor: color, strokeWeight: 5, strokeOpacity: dashed ? 0 : .85,
            icons: dashed ? [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }] : []
          });
          const b = new LatLngBounds();
          path.forEach(p => b.extend(p));
          map.fitBounds(b, { top: 84, right: 44, bottom: 40, left: 44 });
        },
        clearRoute() { if (line) { line.setMap(null); line = null; } },
        center() { return ll(map.getCenter()); }
      };
    },

    // Places API (New) autocomplete. Results are resolved to coordinates only when picked,
    // which keeps the typing + pick inside one billing session.
    async search(q, { center, signal }) {
      const { AutocompleteSuggestion, AutocompleteSessionToken } = await google.maps.importLibrary('places');
      token = token || new AutocompleteSessionToken();
      const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: q, sessionToken: token,
        locationBias: { center: { lat: center.lat, lng: center.lng }, radius: 50000 } // 50 km is Google's maximum
      });
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      return suggestions.filter(s => s.placePrediction).map(s => {
        const p = s.placePrediction;
        return {
          main: p.mainText?.text || p.text.text,
          rest: p.secondaryText?.text || '',
          label: p.text.text,
          async resolve() {
            const place = p.toPlace();
            await place.fetchFields({ fields: ['location', 'addressComponents'] });
            token = null; // session ends when a place is picked
            const cc = place.addressComponents?.find(c => c.types.includes('country'))?.shortText;
            return { ...ll(place.location), label: p.text.text, cc };
          }
        };
      });
    },

    async reverse(lat, lng) {
      try {
        const { Geocoder } = await google.maps.importLibrary('geocoding');
        const { results } = await new Geocoder().geocode({ location: { lat, lng } });
        if (!results[0]) return null;
        return { label: results[0].formatted_address, cc: results[0].address_components?.find(c => c.types.includes('country'))?.short_name };
      } catch { return null; }
    },

    // Routes API. Driving uses live traffic; transit adds the fare and line names where Google has them.
    async route(a, b, mode = 'drive') {
      const travelMode = { drive: 'DRIVE', walk: 'WALK', bike: 'BICYCLE', transit: 'TRANSIT' }[mode];
      const fields = ['routes.distanceMeters', 'routes.duration', 'routes.polyline.encodedPolyline'];
      if (mode === 'transit') fields.push('routes.travelAdvisory.transitFare',
        'routes.legs.steps.transitDetails.transitLine.nameShort', 'routes.legs.steps.transitDetails.transitLine.name');
      const body = {
        origin: { location: { latLng: { latitude: a.lat, longitude: a.lng } } },
        destination: { location: { latLng: { latitude: b.lat, longitude: b.lng } } },
        travelMode
      };
      if (mode === 'drive') body.routingPreference = 'TRAFFIC_AWARE';
      const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': fields.join(',') },
        body: JSON.stringify(body)
      });
      const j = await res.json();
      const r = j.routes && j.routes[0];
      if (!res.ok || !r) throw new Error(j.error?.message || 'No route');
      const out = { km: r.distanceMeters / 1000, min: parseInt(r.duration, 10) / 60, coords: decodePolyline(r.polyline.encodedPolyline), traffic: mode === 'drive' };
      if (mode === 'transit') {
        const f = r.travelAdvisory?.transitFare;
        if (f) out.fare = { amount: Number(f.units || 0) + (f.nanos || 0) / 1e9, currency: f.currencyCode };
        out.lines = [...new Set((r.legs || []).flatMap(l => l.steps || []).map(s => s.transitDetails?.transitLine)
          .filter(Boolean).map(t => t.nameShort || t.name))];
      }
      return out;
    }
  };
}
