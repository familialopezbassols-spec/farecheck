(async () => {
  const CONFIG = window.FARECHECK_CONFIG || {};
  const ESTIMATES = CONFIG.estimates !== false || new URLSearchParams(location.search).has('estimates');
  const isReal = f => !!(f.fixed || f.live); // an official flat fare, a live quote or a price the rider typed in

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Saved and recent places (this browser only) ----
  const store = {
    key: 'farecheck.places.v1',
    load() { try { return JSON.parse(localStorage.getItem(this.key)) || { fav: [], recent: [] }; } catch { return { fav: [], recent: [] }; } },
    save(d) { try { localStorage.setItem(this.key, JSON.stringify(d)); } catch { /* storage off: features just don't persist */ } }
  };
  let places = store.load();
  const same = (a, b) => a && b && Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;
  const slim = p => ({ lat: p.lat, lng: p.lng, label: p.label, cc: p.cc });
  const isFav = p => places.fav.some(f => same(f, p));
  function remember(p) {
    if (!p || p.label === 'Dropped pin') return;
    places.recent = [slim(p), ...places.recent.filter(r => !same(r, p))].slice(0, 8);
    store.save(places);
  }
  function toggleFav(p) {
    places.fav = isFav(p) ? places.fav.filter(f => !same(f, p)) : [slim(p), ...places.fav].slice(0, 10);
    store.save(places);
    return isFav(p);
  }
  // Saved and recent places that make sense here: around the other end of the trip if it's set, else all, nearest first.
  function storedFor(q, role) {
    const other = state[role === 'pickup' ? 'dropoff' : 'pickup'], from = other || view.center();
    const away = p => kmBetween([p.lat, p.lng], [from.lat, from.lng]);
    const split = p => { const [main, ...rest] = p.label.split(', '); return { ...p, main, rest: rest.join(', ') }; };
    const ok = p => (!other || away(p) < 100) && (!q || p.label.toLowerCase().includes(q.toLowerCase()));
    const byDistance = (a, b) => (away(a) > 100) - (away(b) > 100); // keeps newest first within each group
    const fav = places.fav.filter(ok).sort(byDistance).map(p => ({ ...split(p), tag: 'Saved' }));
    const rec = places.recent.filter(p => ok(p) && !isFav(p)).sort(byDistance).map(p => ({ ...split(p), tag: 'Recent' }));
    const known = [...fav, ...rec].slice(0, 6), near = p => known.some(k => kmBetween([k.lat, k.lng], [p.lat, p.lng]) < .15);
    return [...known, ...famousFor(q).filter(p => ok(p) && !near(p))].slice(0, 6);
  }
  // Well-known places, stations and terminals, built in: they show at once, even when the address search is slow or down
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/ø/gi, 'o').replace(/[’']/g, '').toLowerCase();
  function famousFor(q) {
    const mk = key => (FAMOUS[key] || []).map(([main, lat, lng]) => ({ main, lat, lng, rest: CITIES[key].name, label: `${main}, ${CITIES[key].name}`, cc: CITIES[key].cc, famous: true }));
    if (!q) return mk(cityKey);
    const want = plain(q).split(/[\s,]+/).filter(Boolean);
    const hit = p => want.every(w => (' ' + plain(p.label).replace(/[-,]/g, ' ')).includes(' ' + w));
    return [cityKey, ...Object.keys(FAMOUS).filter(k => k !== cityKey && q.length > 3)].flatMap(mk).filter(hit).slice(0, 3);
  }
  // Before there is a trip: your own places, then the city's best known, one tap away
  const PICK = { Saved: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>', Recent: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', plane: '<path d="M10.500 13.500 3 11l1.500-1.500 7 .5L16 5.500c1-1 2.500-1.300 3.200-.7s.3 2.200-.7 3.200L14 12.500l.5 7L13 21l-2.500-7.500zM7 17l3-3"/>', place: '<path d="M12 21c-4.500-5-6.500-8-6.500-11a6.500 6.500 0 0 1 13 0c0 3-2 6-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>' };
  let picks = [];
  function quickPicks() {
    const role = state.dropoff ? 'pickup' : 'dropoff', other = state[role === 'pickup' ? 'dropoff' : 'pickup'];
    picks = state.trip || (state.pickup && state.dropoff) ? [] : storedFor('', role).filter(p => !other || kmBetween([p.lat, p.lng], [other.lat, other.lng]) > .3).slice(0, 5);
    $('quick').hidden = !picks.length;
    $('quick').innerHTML = picks.length ? `<h2>${role === 'pickup' ? 'Start from' : 'Go to'}</h2><ul>${picks.map((p, i) => `<li><button type="button" data-pick="${i}">${svg(PICK[p.tag] || (/airport|terminal|orly/i.test(p.main) ? PICK.plane : PICK.place))}<span><b>${esc(p.main)}</b><small>${esc(p.rest)}</small></span></button></li>`).join('')}</ul>` : '';
  }
  $('quick').addEventListener('click', e => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    const p = picks[+b.dataset.pick], role = state.dropoff ? 'pickup' : 'dropoff';
    setPoint(role, { lat: p.lat, lng: p.lng, label: p.label, cc: p.cc });
    if (!(state.pickup && state.dropoff)) { view.setView([p.lat, p.lng], 15); $(role === 'pickup' ? 'dropoff' : 'pickup').focus({ preventScroll: true }); }
  });

  let cityKey = 'madrid';
  try { cityKey = regionForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { }
  try { if (CITIES[localStorage.getItem('farecheck.city')]) cityKey = localStorage.getItem('farecheck.city'); } catch { }
  let city = CITIES[cityKey];
  const state = { pickup: null, dropoff: null, active: 'pickup', trip: null, live: {}, seen: {}, wait: {} };
  let routeSeq = 0;

  // ---- Map source: Google Maps when a key is set (and not switched off), else OpenStreetMap ----
  let pref = 'google';
  try { pref = localStorage.getItem('farecheck.mapsource') || 'google'; } catch { }
  let B = CONFIG.demo && MAPS.demo ? MAPS.demo : MAPS.osm;
  if (!CONFIG.demo && CONFIG.googleMapsKey && pref === 'google') {
    window.gm_authFailure = () => toast('Google rejected the Maps API key. Check the key and its enabled APIs (see README).');
    try { await MAPS.google.load(CONFIG.googleMapsKey, { mapId: CONFIG.googleMapId }); B = MAPS.google; }
    catch { toast('Google Maps could not load, so the app is using OpenStreetMap.'); }
  }
  const srcSel = $('mapsrc');
  if (CONFIG.googleMapsKey && !CONFIG.demo) {
    srcSel.closest('.field').hidden = false;
    srcSel.value = B === MAPS.google ? 'google' : 'osm';
    srcSel.addEventListener('change', () => { try { localStorage.setItem('farecheck.mapsource', srcSel.value); } catch { } location.reload(); });
  }

  // ---- Map ----
  const view = await B.createMap($('map'), city.center, city.zoom || 13);
  view.onClick((lat, lng) => {
    const role = !state.pickup ? 'pickup' : !state.dropoff ? 'dropoff' : state.active;
    placeAt(role, lat, lng);
  });

  // ---- Points ----
  function setPoint(role, pt, recalc = true) {
    state[role] = pt;
    if (role === 'pickup' && pt) pt.region = pt.region || regionFor(pt.lat, pt.lng, pt.cc);
    $(role).value = pt ? pt.label : '';
    starState(role);
    if (pt) {
      view.setMarker(role, pt, (lat, lng) => placeAt(role, lat, lng));
      if (role === 'pickup' && !state.dropoff) state.active = 'dropoff';
    } else view.removeMarker(role);
    if (recalc) update();
  }

  // Exact coordinates are used for the price and the app links; the address is only a label.
  async function placeAt(role, lat, lng, label = 'Dropped pin') {
    const pt = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), label };
    pt.lookup = B.reverse(pt.lat, pt.lng).then(found => {
      if (!found) return;
      pt.label = found.label; pt.cc = found.cc;
      pt.region = regionFor(pt.lat, pt.lng, pt.cc);
    });
    setPoint(role, pt);
    await pt.lookup;
    if (state[role] === pt) { $(role).value = pt.label; starState(role); renderResults(); }
  }

  // ---- Region: which city's or country's prices apply. It follows the pickup. ----
  // The country matters near borders, so when only the map position is known, wait for the address lookup.
  async function followPickup(a, seq) {
    if (a.region.guess && !a.lookup) { // a saved place from before countries were stored
      a.lookup = B.reverse(a.lat, a.lng).then(found => { if (found?.cc) { a.cc = found.cc; a.region = regionFor(a.lat, a.lng, a.cc); } });
    }
    if (a.region.guess) await a.lookup;
    if (seq === routeSeq && a.region.key) setRegion(a.region.key);
    return a.region.key;
  }
  // The place's famous landmark, next to its name
  function showLandmark() { const l = landmarkFor(cityKey); $('landmark').innerHTML = l.svg; $('landmark').title = l.name; $('place-name').textContent = city.name; $('street').innerHTML = streetFor(cityKey).join('') + CAB; $('end').innerHTML = doodlesFor(cityKey).join(''); settle(); drive(); }
  // The taxi drives past the city's drawings when the place changes or a search starts
  // Every drawing is moved down until it stands on the line
  const settle = () => { for (const d of $('street').children) { const b = d.getBBox(); if (b.height) d.setAttribute('viewBox', `0 ${b.y + b.height - 28.4} 32 32`); } };
  function drive() { const s = $('street'); s.classList.remove('driving'); void s.offsetWidth; s.classList.add('driving'); }
  for (const d of document.querySelectorAll('[data-pin]')) d.innerHTML = PINS[d.dataset.pin];
  function setRegion(key) {
    if (key === cityKey) return;
    cityKey = key; city = CITIES[key];
    $('city').value = key;
    showLandmark();
    try { localStorage.setItem('farecheck.city', key); } catch { }
    calib = {};
    fillCompanies();
    loadCalibration();
  }

  function starState(role) {
    const b = $(role + '-star'), p = state[role];
    b.hidden = !p;
    b.setAttribute('aria-pressed', p && isFav(p) ? 'true' : 'false');
    b.title = p && isFav(p) ? 'Remove from saved places' : 'Save this place';
  }
  for (const role of ['pickup', 'dropoff']) {
    $(role + '-star').addEventListener('click', () => {
      const p = state[role]; if (!p) return;
      toast(toggleFav(p) ? 'Saved. It will show up when you tap an empty box.' : 'Removed from saved places');
      starState('pickup'); starState('dropoff');
    });
  }

  // ---- Address search ----
  for (const role of ['pickup', 'dropoff']) {
    const input = $(role), list = $(role + '-list');
    let items = [], sel = -1, timer, ctrl;
    const NOTHING = { info: 'No places found. Try another spelling, or tap the map.' };

    const draw = () => {
      list.innerHTML = items.map((it, i) =>
        it.info ? `<li class="info" role="presentation">${esc(it.info)}</li>` : `<li role="option" data-i="${i}" aria-selected="${i === sel}">${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}${esc(it.main)}${it.rest ? `<small>${esc(it.rest)}</small>` : ''}</li>`).join('');
    };
    const close = () => { items = []; sel = -1; draw(); };
    const showStored = q => { items = storedFor(q, role); sel = -1; draw(); };
    // When the main search fails, offer the backup, which only searches on a tap.
    const offerBackup = q => {
      items = [...storedFor(q, role), B.searchBackup
        ? { main: `Search for "${q}"`, rest: 'Live suggestions are not working right now', backup: q }
        : { info: 'Address search is not working right now. Tap the map instead.' }];
      sel = -1; draw();
    };
    const choose = async it => {
      if (it.info) return;
      if (it.backup) {
        items = [{ info: 'Searching…' }]; draw();
        try { items = await B.searchBackup(it.backup, { center: state[role === 'pickup' ? 'dropoff' : 'pickup'] || view.center() }); if (!items.length) items = [NOTHING]; }
        catch { items = [{ info: 'Address search is not working right now. Tap the map instead.' }]; }
        sel = -1; return draw();
      }
      close();
      if (it.resolve) { // Google suggestions get their coordinates only when picked
        try { it = { ...it, ...await it.resolve() }; } catch { return toast('Could not find that place. Try another search.'); }
      }
      setPoint(role, { lat: it.lat, lng: it.lng, label: it.label, cc: it.cc });
      if (!(state.pickup && state.dropoff)) view.setView([it.lat, it.lng], 16);
      if (role === 'pickup' && !state.dropoff) $('dropoff').focus();
      else input.blur(); // closes the phone's keyboard, so the trip can be seen
    };

    input.addEventListener('focus', () => {
      state.active = role; hint(); if (!input.value.trim()) showStored(''); else input.select();
      if (!wide.matches) setTimeout(() => { if (document.activeElement === input) scrollTo({ top: document.querySelector('.panel').offsetTop, behavior: calm() ? 'auto' : 'smooth' }); }, 60);
    });
    input.addEventListener('input', () => {
      clearTimeout(timer); ctrl?.abort(); // an older, slower answer must not replace a newer one
      const q = input.value.trim();
      if (q.length < 3) return showStored(q);
      timer = setTimeout(async () => {
        const mine = ctrl = new AbortController();
        const slow = setTimeout(() => { if (!mine.signal.aborted) { items = [...storedFor(q, role), { info: 'Searching…' }]; sel = -1; draw(); } }, 800);
        try {
          const other = state[role === 'pickup' ? 'dropoff' : 'pickup'];
          const found = await B.search(q, { center: other || view.center(), near: !!other, signal: mine.signal });
          if (mine.signal.aborted) return;
          const stored = storedFor(q, role).slice(0, 2);
          items = [...stored, ...found.filter(f => !stored.some(s => s.label === f.label || same(s, f) || (s.famous && kmBetween([s.lat, s.lng], [f.lat, f.lng]) < .2 && plain(f.main) === plain(s.main))))].slice(0, 7);
          if (!items.length) items = [NOTHING];
          sel = -1; draw();
        } catch { if (!mine.signal.aborted && document.activeElement === input) offerBackup(q); }
        finally { clearTimeout(slow); }
      }, 300);
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && items.length) { sel = (sel + 1) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp' && items.length) { sel = (sel - 1 + items.length) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (items.length) choose(items[Math.max(sel, 0)]); }
      else if (e.key === 'Escape') { ctrl?.abort(); close(); }
    });
    input.addEventListener('blur', () => setTimeout(() => {
      if (document.activeElement === input) return; // came straight back
      clearTimeout(timer); ctrl?.abort(); close();
      if (!input.value.trim() && state[role]) setPoint(role, null); // cleared field removes the pin
      else if (state[role] && input.value !== state[role].label) input.value = state[role].label; // keep the label in step with the pin
    }, 150));
    list.addEventListener('mousedown', e => {
      const li = e.target.closest('li'); if (!li) return;
      e.preventDefault(); if (li.dataset.i) choose(items[+li.dataset.i]);
    });
  }

  $('trip').addEventListener('submit', e => {
    drive();
    e.preventDefault();
    const missing = ['pickup', 'dropoff'].find(r => !state[r]);
    if (missing) { toast(missing === 'pickup' ? 'Choose where you start first.' : 'Choose where you want to go first.'); return $(missing).focus(); }
    $('summary').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
  });

  $('swap').addEventListener('click', () => {
    const a = state.pickup, b = state.dropoff;
    setPoint('pickup', null, false); setPoint('dropoff', null, false);
    setPoint('pickup', b, false); setPoint('dropoff', a);
  });

  // Inside the iOS/Android app, use Capacitor's native location (proper permission prompt);
  // in a browser, use the standard web API.
  const NATIVE = !!window.Capacitor?.isNativePlatform?.();
  const NativeGeo = NATIVE && window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('Geolocation') : null;
  async function getPosition(fresh) {
    const ask = opts => NativeGeo ? NativeGeo.getCurrentPosition(opts)
      : new Promise((resolve, reject) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(resolve, reject, opts) : reject(new Error('unavailable')));
    try { return await ask({ enableHighAccuracy: true, timeout: 10000, maximumAge: fresh ? 0 : 30000 }); }
    catch (err) {
      if (fresh || refused(err)) throw err;
      return ask({ enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }); // indoors, GPS can fail where Wi-Fi works
    }
  }
  const refused = err => err?.code === 1 || /denied/i.test(err?.message || '');

  // "My location": one tap the first time. After that the app finds you by itself each time it opens.
  const LOCATE = 'farecheck.locate.v1';
  let locating = false;
  async function locate(auto) {
    if (locating) return;
    locating = true;
    const btn = $('locate'), was = state.pickup;
    btn.setAttribute('aria-busy', 'true'); btn.querySelector('span').textContent = 'Finding you…';
    try {
      const { coords: { latitude, longitude, accuracy } } = await getPosition();
      try { localStorage.setItem(LOCATE, '1'); } catch { }
      if (state.pickup !== was || (auto && $('pickup').value.trim())) return; // you chose or started typing a place meanwhile
      placeAt('pickup', latitude, longitude, 'My location');
      if (accuracy > 40) sharpen(state.pickup, accuracy);
      if (!state.dropoff) view.setView([latitude, longitude], 16);
      if (accuracy > 200) toast('This is only roughly where you are. Drag the pin to fix it.', 6000);
    } catch (err) {
      if (refused(err)) { try { localStorage.removeItem(LOCATE); } catch { } }
      if (auto) return;
      toast(!refused(err) ? 'Could not find you just now. Try again, or type the address.'
        : NATIVE ? 'Location is off for Farecheck. Turn it on in your phone\u2019s settings, or type the address.'
        : /iPhone|iPad/.test(navigator.userAgent) ? 'Location is off. On your iPhone open Settings, Privacy & Security, Location Services, Safari Websites. Or type the address.'
        : 'Location is off for this page. Allow it in your browser\u2019s settings, or type the address.', 8000);
    } finally {
      locating = false;
      btn.removeAttribute('aria-busy'); btn.querySelector('span').textContent = 'My location';
    }
  }
  $('locate').addEventListener('click', () => locate());
  // A phone's first answer is often rough. Ask again, up to twice, and move the pin if the new one is clearly better
  // and you have not moved it, changed it or set off on a trip meanwhile.
  async function sharpen(pin, best) {
    for (let i = 0; i < 2 && best > 40; i++) {
      await new Promise(done => setTimeout(done, 1500));
      let c; try { c = (await getPosition(true)).coords; } catch { return; }
      if (state.pickup !== pin || state.dropoff) return;
      if (!(c.accuracy < best * .7)) continue;
      best = c.accuracy;
      placeAt('pickup', c.latitude, c.longitude, 'My location'); pin = state.pickup;
      view.setView([c.latitude, c.longitude], 16);
    }
  }

  $('demand').addEventListener('change', renderResults);

  const citySel = $('city');
  const byName = (a, b) => a[1].name.localeCompare(b[1].name);
  const options = list => list.sort(byName).map(([k, c]) => `<option value="${k}">${flagOf(c.cc)} ${esc(c.name)}</option>`).join('');
  const all = Object.entries(CITIES);
  citySel.innerHTML =
    `<optgroup label="Cities in Europe">${options(all.filter(([, c]) => !c.country && c.cc !== 'us' && c.cc !== 'mx'))}</optgroup>
     <optgroup label="Cities in the United States">${options(all.filter(([, c]) => !c.country && c.cc === 'us'))}</optgroup>
     <optgroup label="Cities in Mexico">${options(all.filter(([, c]) => !c.country && c.cc === 'mx'))}</optgroup>
     <optgroup label="Anywhere else in…">${options(all.filter(([, c]) => c.country))}</optgroup>`;
  citySel.value = cityKey;
  showLandmark();
  citySel.addEventListener('change', () => {
    setPoint('pickup', null, false); setPoint('dropoff', null);
    setRegion(citySel.value);
    view.setView(city.center, city.zoom || 13);
  });

  // ---- Routes for every way of travelling ----
  const SPEED = { drive: 22, walk: 4.8, bike: 15 }; // km/h used when a router is unavailable
  const straight = (a, b) => [[a.lat, a.lng], [b.lat, b.lng]];

  async function route(a, b, mode) {
    try {
      const r = await B.route(a, b, mode);
      // Google's driving times include live traffic; OSRM's don't, so pad those.
      return { ...r, min: mode === 'drive' && !r.traffic ? r.min * city.trafficFactor : r.min, exact: true };
    } catch {
      // Fallback: straight line with a typical city detour factor and an average speed.
      const km = kmBetween([a.lat, a.lng], [b.lat, b.lng]) * (mode === 'drive' ? 1.35 : 1.25);
      return { km, min: km / SPEED[mode] * 60, coords: straight(a, b), exact: false, traffic: false };
    }
  }

  // Public transport: real route and fare from Google when available; otherwise an estimate
  // (10 min walking to and from stops, 5 min waiting, 25 km/h on board) with the city's ticket price.
  async function transitRoute(a, b) {
    if (B.supportsTransit) {
      try { return { ...await B.route(a, b, 'transit'), exact: true }; } catch { /* no transit route: estimate */ }
    }
    const km = kmBetween([a.lat, a.lng], [b.lat, b.lng]) * 1.3;
    return { km, min: 15 + km / 25 * 60, coords: straight(a, b), exact: false, estimate: true };
  }

  const NOT_COVERED = 'No prices for this pickup yet. Farecheck covers Europe, the United States and Mexico.';
  const MAX_KM = 300; // straight line; beyond this a ride comparison makes no sense
  const message = text => { $('summary').innerHTML = `<p class="notice">${esc(text)}</p>`; $('results').innerHTML = ''; $('source').textContent = ''; };

  const wide = matchMedia('(min-width:801px)');
  // Once there is a trip, the form shrinks to its two addresses and the choice of apps moves next to the rides
  function showTrip(on) {
    document.querySelector('.app').classList.toggle('has-trip', on);
    (on ? $('company-slot') : document.querySelector('.opts')).append($('company').closest('.field'));
    if (!on) $('rides-head').hidden = true;
    if (on && !wide.matches && scrollY > 0) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    quickPicks();
  }
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  async function update() {
    hint();
    view.clearRoute();
    state.trip = null; state.live = {}; state.seen = {}; state.wait = {}; state.modes = null; $('types').hidden = true;
    const seq = ++routeSeq;
    const a = state.pickup, b = state.dropoff;
    if (!(a && b)) {
      $('summary').innerHTML = ''; $('results').innerHTML = '';
      showTrip(false);
      if (a && !await followPickup(a, seq) && seq === routeSeq) message(NOT_COVERED); // also shows the right city early
      return;
    }
    showTrip(true); $('rides-head').hidden = true;
    $('summary').innerHTML = `<div class="head"><h2 class="section">Ways to get there</h2></div><div class="modes wait" aria-hidden="true">${'<span class="mode"><i></i><i></i><i></i></span>'.repeat(5)}</div><p class="loading" role="status">Working out the routes…</p>`;
    $('results').innerHTML = '';
    const key = await followPickup(a, seq);
    if (seq !== routeSeq) return;
    if (!key) return message(NOT_COVERED);
    if (kmBetween([a.lat, a.lng], [b.lat, b.lng]) > MAX_KM) return message('These two places are too far apart for a taxi or ride app. Check that both are right, or try a train or flight.');
    const [drive, walk, bike, transit] = await Promise.all([route(a, b, 'drive'), route(a, b, 'walk'), route(a, b, 'bike'), transitRoute(a, b)]);
    if (seq !== routeSeq) return; // a newer request has started

    state.trip = { ...drive, pickup: a, dropoff: b };
    state.modes = { drive, walk, bike, transit };
    state.mode = 'ride';
    remember(a); remember(b);
    renderResults();
    if (!locked()) fetchLive(seq);
  }

  // ---- Live prices (optional) ----
  // If FARECHECK_CONFIG.quotesApi is set, ask your server for real quotes. Any product it
  // answers for shows the live price; the rest keep the estimate. See README.
  async function fetchLive(seq) {
    if (!CONFIG.quotesApi) return;
    try {
      const res = await fetch(CONFIG.quotesApi, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: cityKey, pickup: state.pickup, dropoff: state.dropoff, products: city.products.map(p => p.id) })
      });
      if (!res.ok) return;
      const j = await res.json();
      if (seq !== routeSeq) return;
      state.live = j.quotes || {};
      renderResults();
    } catch { /* server unreachable: estimates stay */ }
  }

  // ---- Credits (off unless creditsApi is set): ride prices cost 1 credit per trip ----
  const credits = makeCredits(CONFIG, { native: NATIVE });
  const n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
  const pt = p => p.lat.toFixed(3) + ',' + p.lng.toFixed(3); // about 100 m, so nudging a pin isn't a new trip
  const tripKey = () => pt(state.trip.pickup) + ';' + pt(state.trip.dropoff);
  const locked = () => credits.on && !credits.unlocked(tripKey());
  const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const hours = `${credits.quiet.from}:00 to ${credits.quiet.to}:00`;

  function creditsBar() {
    const el = $('credits');
    el.hidden = !credits.on;
    if (!credits.on) return;
    const free = Date.now() < credits.freeUntil;
    el.innerHTML = `<span>${credits.balance === null ? 'Credits' : n(credits.balance, 'credit', 'credits')}${free ? ` · free until ${esc(clock(credits.freeUntil))}` : ''}${credits.test ? ' <em>Test: no real money</em>' : ''}</span>
      <button type="button" id="topup-open">Top up</button>`;
  }
  const unlockCard = count => `<li class="unlock">
      <b>Compare ${n(count, 'ride price', 'ride prices')} for this trip</b>
      ${credits.canClaim() ? `<button type="button" id="claim" class="primary">Start my free ${credits.quiet.minutes} minutes</button>` : ''}
      <button type="button" id="unlock"${credits.canClaim() ? '' : ' class="primary"'}>Show prices for 1 credit</button>
      ${credits.adsFor(city.cc).length ? `<button type="button" class="watch">Watch ads for free credits</button>` : ''}
      <span class="muted small">1 credit is 1 cent. You can look at this trip again for 30 minutes without paying. Public transport, scooter, bike and walking are always free.${credits.canClaim() ? '' : ` Every day from ${hours} you get ${credits.quiet.minutes} minutes of free searches.`}</span>
    </li>`;

  let unlockedAt = 0;
  async function pay(btn, action) {
    btn.disabled = true;
    try { await action(); unlockedAt = Date.now(); renderResults(); if (state.trip && !locked()) fetchLive(routeSeq); }
    catch (e) {
      btn.disabled = false;
      if (e.status === 402) return openTopup('You have no credits left.');
      toast(e.name === 'TimeoutError' || e instanceof TypeError ? 'No connection to the credits service. Try again in a moment.' : e.message);
    }
  }
  $('results').addEventListener('click', e => {
    if (e.target.id === 'unlock') pay(e.target, () => credits.spend(tripKey()));
    if (e.target.id === 'claim') pay(e.target, () => credits.claimFree());
  });
  // Watching ads: 2 ads = 1 credit
  const ADS = window.FARECHECK_ADS;
  let showing = null; // { view, ad, left, timer }
  async function watchAd() {
    closeTopup();
    try { showing = { ...await credits.startAd(city.cc), left: ADS.SECONDS }; }
    catch (e) { return toast(e.name === 'TimeoutError' || e instanceof TypeError ? 'No connection. Try again in a moment.' : e.message); }
    const { ad } = showing;
    $('ad-body').innerHTML = `<p class="muted small">Ad from ${esc(ad.business)}</p><h2 id="ad-title">${esc(ad.title)}</h2><p>${esc(ad.text)}</p>
      <a class="go" href="${esc(ad.link)}" target="_blank" rel="noopener sponsored" data-ad="${esc(ad.id)}">Visit ${esc(ad.business)}</a>`;
    $('ad-next').hidden = true;
    $('ad').hidden = false;
    $('ad-close').textContent = 'Close without earning';
    $('ad-close').focus();
    const tick = () => { $('ad-left').textContent = `${showing.left} seconds left`; };
    tick();
    showing.timer = setInterval(async () => {
      if (document.hidden || !showing) return; // the clock stops while the app isn't on screen
      showing.left--; tick();
      if (showing.left > 0) return;
      clearInterval(showing.timer);
      const { view } = showing;
      try {
        await credits.endAd(view);
        const earned = credits.adsToGo === ADS.PER_CREDIT;
        $('ad-left').textContent = earned ? 'You earned 1 credit.' : `${n(credits.adsToGo, 'more ad', 'more ads')} for 1 credit.`;
        $('ad-next').textContent = earned ? 'Watch more' : 'Next ad';
        $('ad-next').hidden = false; $('ad-close').textContent = 'Done';
      } catch (e) { $('ad-left').textContent = e.message; $('ad-close').textContent = 'Close'; }
    }, 1000);
  }
  function closeAd() { clearInterval(showing?.timer); showing = null; $('ad').hidden = true; }
  $('ad-close').addEventListener('click', closeAd);
  $('ad-next').addEventListener('click', () => { closeAd(); watchAd(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('ad').hidden) closeAd(); });
  document.addEventListener('click', e => { if (e.target.closest('.watch')) watchAd(); });

  // One labelled ad under the prices. It never changes the order of the rides.
  const sponsor = () => {
    const list = ADS.running(city.cc, credits.test ? ADS.EXAMPLES : ADS.ADS);
    if (!list.length) return '';
    const ad = list[routeSeq % list.length];
    return `<li class="sponsor"><span class="muted small">Ad from ${esc(ad.business)}</span><b>${esc(ad.title)}</b><span>${esc(ad.text)}</span>
      <a class="go" href="${esc(ad.link)}" target="_blank" rel="noopener sponsored" data-ad="${esc(ad.id)}">Visit ${esc(ad.business)}</a></li>`;
  };

  $('independent').hidden = Object.keys(CONFIG.partnerLinks || {}).length > 0; // no longer true once a company pays

  // Count taps for the companies (off unless clicksApi is set): what was tapped and the city, nothing about the rider.
  const CLICKS = (CONFIG.clicksApi || '').replace(/\/$/, '');
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-ad], a[data-product]');
    if (!a || !CLICKS || credits.test) return;
    const body = JSON.stringify({ kind: a.dataset.ad ? 'ad' : 'ride', id: a.dataset.ad || a.dataset.product, city: cityKey });
    try { fetch(CLICKS + '/clicks', { method: 'POST', body, keepalive: true }).catch(() => { }); } catch { /* counting must never get in the way */ }
  });

  $('credits').addEventListener('click', e => { if (e.target.id === 'topup-open') openTopup(); });

  function openTopup(why) {
    $('topup-why').textContent = why || '1 credit is 1 cent and shows you every ride price for one trip.';
    $('topup-packs').innerHTML = credits.packs.map(p => `<button type="button" data-pack="${esc(p.id)}"><b>${p.credits} credits</b><span>${new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 }).format(p.cents / 100)}</span></button>`).join('')
      || '<p class="error">Top-ups could not be loaded. Close this and try again.</p>';
    if (!credits.packs.length) credits.load().catch(() => { });
    $('topup-ads').hidden = !credits.adsFor(city.cc).length;
    $('topup-test').hidden = !credits.test;
    $('topup-code').hidden = !credits.code || credits.test;
    $('topup-mycode').textContent = credits.code;
    $('topup-error').hidden = true;
    $('topup').hidden = false;
    $('topup-close').focus();
  }
  const closeTopup = () => { $('topup').hidden = true; };
  const topupError = e => { $('topup-error').textContent = e.name === 'TimeoutError' || e instanceof TypeError ? 'No connection. You have not been charged. Try again.' : e.message; $('topup-error').hidden = false; };
  $('topup-close').addEventListener('click', closeTopup);
  $('topup').addEventListener('click', e => { if (e.target === $('topup')) closeTopup(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('topup').hidden) closeTopup(); });
  $('topup-packs').addEventListener('click', async e => {
    const b = e.target.closest('[data-pack]'); if (!b) return;
    const all = [...$('topup-packs').children]; all.forEach(x => { x.disabled = true; });
    try { if (await credits.topUp(b.dataset.pack)) { closeTopup(); toast('Credits added.'); } }
    catch (err) { topupError(err); all.forEach(x => { x.disabled = false; }); }
  });
  $('topup-copy').addEventListener('click', () => navigator.clipboard?.writeText(credits.code).then(() => toast('Code copied. Keep it somewhere safe.')).catch(() => { }));
  $('topup-use').addEventListener('click', async () => {
    const v = $('topup-have').value.trim(); if (!v) return;
    if (credits.test) return topupError(new Error('Codes don\u2019t work in the test.'));
    try { await credits.useCode(v); $('topup-have').value = ''; closeTopup(); toast('Your credits are on this phone now.'); } catch (err) { topupError(err); }
  });
  credits.change = () => { creditsBar(); };
  async function startCredits() {
    if (!credits.on) return;
    creditsBar();
    const back = credits.returning();
    try { await credits.load(); } catch (e) { creditsBar(); if (e.status === 401) toast('Your credits code was not found. Enter it again under Top up.'); }
    const r = await back;
    if (r === 'added') toast('Payment received. Your credits are ready.');
    if (r === 'waiting') toast('Payment received by Stripe. Your credits can take a few minutes to appear.');
    if (r === 'cancelled') toast('Top-up cancelled. You have not been charged.');
    if (state.trip) renderResults();
  }

  // ---- Results ----
  const money = (v, dp = 0) => {
    dp = Math.min(dp, currencyInfo(city.currency).dp); // no cents in crowns, forints...
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: city.currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: dp, minimumFractionDigits: dp }).format(v);
  };
  const dist = km => city.units === 'mi' ? `${(km / 1.609344).toFixed(1)} miles` : `${km.toFixed(1)} km`;

  // ---- Ways to travel: one card each; tap one to see its route on the map ----
  const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    ride: svg('<path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11"/><rect x="3.5" y="11" width="17" height="5.5" rx="1.5"/><path d="M6.5 16.5v2M17.5 16.5v2"/><circle cx="7.5" cy="13.8" r=".6" fill="currentColor"/><circle cx="16.5" cy="13.8" r=".6" fill="currentColor"/>'),
    transit: svg('<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14M8 20l1.5-3M16 20l-1.5-3"/><circle cx="8.5" cy="13.8" r=".6" fill="currentColor"/><circle cx="15.5" cy="13.8" r=".6" fill="currentColor"/>'),
    scooter: svg('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 18h9l2.5-11H20M15 7h2.5"/>'),
    bike: svg('<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M12 16l3-7M8.5 6H11"/>'),
    rent: svg('<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17l4-6h5l3 6M12 17l3-6M8.5 10H11"/><rect x="2.5" y="2.5" width="8" height="4.5" rx="1.2"/>'),
    walk: svg('<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3M12 15l-1.2-5.5L15 11l3 1M10.8 9.5 8 12.5"/>')
  };
  const dur = m => { const t = Math.max(1, Math.round(m)); return t < 60 ? `${t} min` : `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}`; };
  const bounds = f => { const s = currencyInfo(city.currency).step; return [Math.floor(f.low / s) * s, Math.ceil(f.high / s) * s]; };
  const range = f => { const [lo, hi] = bounds(f); return lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`; };

  const rentPrice = o => o.price === 0 ? 'Free' : (o.est ? '~' : '') + money(o.price, Number.isInteger(o.price) ? 0 : 2);
  const KINDS = { bike: 'Bike', ebike: 'Electric bike', scooter: 'Scooter' };
  function rentList(rent) {
    return `<h2 class="section">Rental bikes ${rent.scooters ? 'and scooters ' : ''}in ${esc(city.name)}</h2><ul class="rents">${rent.rows.map(o => {
      const tag = o === rent.best && rent.verdict ? `<em>${rent.verdict}</em>` : o.closed ? '<em class="off">Closed for winter</em>' : o.members ? `<em class="off">${esc(o.members)}</em>` : o.area ? `<em class="off">${esc(o.area)}</em>` : '';
      const price = o.price !== null ? rentPrice(o) + (o.pass ? '<small>day pass</small>' : '') : `<small>${o.tooLong ? 'Too long for one ride' : o.members ? '' : 'Price on their site'}</small>`;
      return `<li>${ICONS[o.kind === 'scooter' ? 'scooter' : 'bike']}<span class="rn"><b>${esc(o.name)}</b>${tag}<small>${esc(KINDS[o.kind])}${o.note ? '. ' + esc(o.note) : ''}</small></span><span class="rp">${price}</span>${
        o.link ? `<a href="${esc(rentalLink(o.name, o.link))}" target="_blank" rel="noopener">Open<span class="sr"> ${esc(o.name)}</span></a>` : ''}</li>`;
    }).join('')}</ul><p class="muted small">${rent.scooterNote ? esc(rent.scooterNote) + ' ' : ''}Prices are for this trip. The ones with ~ are estimates. Most companies ask you to be 18.</p>`;
  }

  function modeList(best, lock) {
    const m = state.modes, tr = city.transit, rent = rentalsFor(cityKey, m.bike.min), rb = rent.best;
    const tFare = m.transit.fare && m.transit.fare.currency === city.currency ? m.transit.fare.amount : tr.fare(m.transit.km);
    const farTransit = !m.transit.fare && m.transit.km > 45; // past a city ticket: regional trains cost more
    const tPrice = farTransit ? 'Varies' : tFare === 0 ? 'Free' : (m.transit.fare || tr.rates === 'official' ? '' : '~') + money(tFare, 2);
    return [
      { id: 'ride', name: 'Taxi or ride', r: m.drive, color: '#ffcc00', low: best.f.low,
        price: lock ? '1 credit' : !ESTIMATES && !isReal(best.f) ? 'In the app' : best.f.fixed ? money(best.f.low) : best.f.live && best.f.low === best.f.high ? money(best.f.low, 2) : range(best.f), each: lock || (!ESTIMATES && !isReal(best.f)) ? '' : each(best.f),
        detail: `${lock ? '' : !ESTIMATES && !isReal(best.f) ? 'Tap \u201cGet the real prices\u201d below. ' : `Cheapest ${ESTIMATES ? 'option' : 'real price so far'} is ${best.p.name}. `}${dist(m.drive.km)} by road, ${m.drive.traffic ? 'with live traffic' : 'with typical traffic'}. ${lock ? 'Compare the ride prices below.' : ''}`.trim() },
      { id: 'transit', name: tr.name, r: m.transit, color: '#7a3db8', low: tFare, price: tPrice,
        detail: [m.transit.lines?.length ? `Lines: ${m.transit.lines.join(', ')}.` : '',
          m.transit.estimate ? 'Journey time is an estimate (walk to the stop, wait, ride); add a Google Maps key for real timetables.' : '',
          m.transit.fare ? 'Fare from Google.' : farTransit ? 'A trip this long needs a regional train or bus. Check the local company for the price.' : tr.note].filter(Boolean).join(' ') },
      { id: 'rent', name: rb?.kind === 'scooter' ? 'Rental scooter' : 'Rental bike', icon: rb?.kind === 'scooter' ? 'scooter' : 'rent', r: m.bike, color: '#c2410c', low: rb ? rb.price : Infinity,
        price: rb ? rentPrice(rb) : 'See list', rent,
        detail: `${rent.tie ? 'Several companies cost about the same. ' : rent.verdict ? `${rent.verdict}: ${rb.name}${rb.pass ? ', with a day pass' : ''}. ` : ''}${dist(m.bike.km)} on a cycling route.` },
      { id: 'bike', name: 'Own bike', r: m.bike, color: '#2a7d3f', low: 0, price: 'Free', detail: `${dist(m.bike.km)} on a cycling route.` },
      { id: 'walk', name: 'Walk', r: m.walk, color: '#6b7280', dashed: true, low: 0, price: 'Free', detail: `${dist(m.walk.km)} on foot.` }
    ];
  }

  // What cycling is like here, and what there is to rent, whichever card is open.
  function bikeTip({ rent, r }, sel) {
    if (r.km > 25 || !(rent.known || rent.noScooters)) return '';
    const text = [rent.known, rent.noScooters && !sel.rent ? rent.scooterNote : ''].filter(Boolean).join(' ');
    return text ? `<div class="bike-tip">${ICONS.bike}<p>${esc(text)}${sel.rent ? '' : ' <button type="button" class="report-link" data-mode="rent">See rental bikes</button>'}</p></div>` : '';
  }

  // The clock where the trip is, not the phone's. Whole countries with several time zones get no clock.
  const arriveAt = x => city.tz && !(city.country && /^(us|mx|es|pt)$/.test(city.cc)) ? new Date(Date.now() + x.r.min * 60e3).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: city.tz }) : '';

  const m150 = () => state.trip.km > 150;
  function renderModes(best, lock) {
    const list = modeList(best, lock);
    const fastest = list.reduce((a, b) => b.r.min < a.r.min ? b : a);
    const sel = list.find(x => x.id === state.mode) || list[0];
    const key = sel.id + ':' + routeSeq;
    if (state.drawn !== key) { view.drawRoute(sel.r.coords, sel.dashed || !sel.r.exact, sel.color, sel.id === 'ride'); state.drawn = key; }
    $('summary').innerHTML =
      `<div class="head"><h2 class="section">Ways to get there</h2><span class="mark">${doodlesFor(cityKey)[1]}</span><button type="button" id="share" class="share">${SHARE}Share</button></div>
      <div class="modes" role="tablist" aria-label="Ways to travel">${list.map(x => `
        <button type="button" role="tab" class="mode${x === sel ? ' on' : ''}" data-mode="${x.id}" aria-selected="${x === sel}" style="--c:${x.color}">
          ${ICONS[x.icon || x.id]}<b>${dur(x.r.min)}</b><span class="mp">${esc(x.each || x.price)}</span><span class="mn">${esc(x.name)}</span>${x === fastest ? '<em>Fastest</em>' : ''}
        </button>`).join('')}</div>
      <p class="mode-detail"><b>${esc(sel.name)}: ${esc(dur(sel.r.min))}, ${esc(sel.price.replace('In the app', 'price in the app'))}${sel.each ? `, ${esc(sel.each)}` : ''}.</b>${arriveAt(sel) ? ` Leave now, arrive around ${esc(arriveAt(sel))}${sel.id === 'ride' ? ', plus the wait for the car' : ''}.` : ''} ${esc(sel.detail)}</p>` + (sel.rent ? rentList(sel.rent) : '') + bikeTip(list.find(x => x.rent), sel) +
      (sel.r.exact || sel.r.estimate ? '' : '<p class="warn">Route service unavailable, so this distance is estimated from a straight line.</p>') +
      (m150() ? '<p class="warn">This is a long trip. Many drivers and apps won\u2019t take it, or will agree a price first.</p>' : '');
  }

  $('summary').addEventListener('click', e => {
    if (e.target.closest('#share')) return shareTrip();
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    state.mode = b.dataset.mode;
    renderResults();
  });

  // ---- Share a trip: a link that opens Farecheck with the same start and arrival. Everything is in the link itself,
  // after the #, which browsers do not send to any server. ----
  const SITE = 'https://familialopezbassols-spec.github.io/farecheck/';
  const SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.500M8 7l4-4 4 4M6 11.500H5v9h14v-9h-1"/></svg>';
  async function shareTrip() {
    const one = p => [p.lat.toFixed(5), p.lng.toFixed(5), p.cc || '', p.label].map(encodeURIComponent).join(',');
    const url = `${NATIVE || !/^https?:$/.test(location.protocol) ? SITE : location.origin + location.pathname}#trip=${one(state.trip.pickup)};${one(state.trip.dropoff)}`;
    const text = `${state.trip.pickup.label} to ${state.trip.dropoff.label}`;
    if (navigator.share) { try { return await navigator.share({ title: 'Farecheck', text, url }); } catch (err) { if (err?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied. Send it to anyone.'); } catch { toast('Could not share from this browser.'); }
  }
  function openShared() {
    const m = /^#trip=([^;]+);([^;]+)$/.exec(location.hash); if (!m) return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { }
    const read = s => {
      let v; try { v = s.split(',').map(decodeURIComponent); } catch { return null; }
      const lat = parseFloat(v[0]), lng = parseFloat(v[1]);
      return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng, cc: /^[a-z]{2}$/i.test(v[2]) ? v[2] : undefined, label: (v.slice(3).join(', ') || 'Shared place').replace(/\s+/g, ' ').slice(0, 90) } : null;
    };
    const a = read(m[1]), b = read(m[2]); if (!a || !b) return false;
    setPoint('pickup', a, false); setPoint('dropoff', b);
    return true;
  }
  window.addEventListener('hashchange', openShared);

  const openInfo = new Set(); // rides whose Details are open, kept open when the list is drawn again
  $('results').addEventListener('click', e => {
    const d = e.target.closest('summary')?.parentElement; // still in its old state here: the browser flips it after this
    if (d) openInfo[d.open ? 'delete' : 'add'](d.dataset.id);
  });
  let people = 1; // how many are riding: splits real prices, and small cars go last
  const tooSmall = p => seatsOf(p) < people;
  const each = f => people > 1 && (f.seen || f.fixed || (f.live && f.low === f.high)) ? money(f.low / people, 2) + ' each' : '';

  function renderResults() {
    const t = state.trip;
    if (!t) return;
    const demand = $('demand').value, now = new Date();
    const priced = list => list.map(p => {
        const live = state.live[p.id];
        const c = calib[p.id];
        const seen = state.seen[p.id];
        const f = seen ? { low: seen, high: seen, mid: seen, live: true, seen: true }
          : live && isFinite(live.low) && isFinite(live.high)
          ? { low: +live.low, high: +live.high, mid: (+live.low + +live.high) / 2, live: true }
          : { ...estimateFare(city, p, t, demand, now, c ? c.factor : 1), calib: c };
        return { p, prov: PROVIDERS[p.provider], f };
      })
      .sort((a, b) => tooSmall(a.p) - tooSmall(b.p) || (sortBy === 'comfort' ? comfortOf(b.p) - comfortOf(a.p) || (ratingFor(b.p.provider)?.comfort || 0) - (ratingFor(a.p.provider)?.comfort || 0)
        : sortBy === 'wait' ? (state.wait[a.p.id] ?? 999) - (state.wait[b.p.id] ?? 999) || (b.p.type === 'fast') - (a.p.type === 'fast')
        : sortBy === 'size' ? seatsOf(b.p) - seatsOf(a.p) : (b.p.type === 'fast') - (a.p.type === 'fast')) || (ESTIMATES ? 0 : isReal(b.f) - isReal(a.f)) || a.f.mid - b.f.mid); // ties, and "price": cheapest first
    const rows = priced(ridesOfType(city, rideType).filter(p => company === 'all' || p.provider === company));
    const fit = rows.some(r => !tooSmall(r.p)) ? rows.filter(r => !tooSmall(r.p)) : rows;
    const realOnes = ESTIMATES ? fit : fit.filter(r => isReal(r.f));
    const cheapest = (realOnes.length ? realOnes : rows.length ? fit : priced(ridesOfType(city, 'all'))).reduce((a, b) => b.f.mid < a.f.mid ? b : a);
    const anySample = rows.some(r => !r.f.live && !r.f.fixed && !r.f.calib && r.p.rates === 'sample');

    const lock = locked();
    renderModes(cheapest, lock);
    renderTypes(rows, lock);
    if (!rows.length) {
      $('results').innerHTML = `<li class="notice">Farecheck doesn\u2019t know any ${esc(RIDE_TYPES[rideType].name.toLowerCase())} rides ${company === 'all' ? '' : 'from ' + esc(PROVIDERS[company].name) + ' '}here. Choose All cars${company === 'all' ? '' : ' or search all apps'}.</li>`;
      $('source').textContent = '';
      return;
    }
    if (lock) { $('results').innerHTML = unlockCard(rows.length); $('source').textContent = ''; return; }

    const shown = expanded ? rows : rows.filter((r, i) => i < 6 || !r.p.type || r.f.seen), more = rows.length - shown.length; // ordinary cars are never hidden
    const waits = rows.map(r => state.wait[r.p.id]).filter(w => w !== undefined), soonest = waits.length > 1 ? Math.min(...waits) : null;
    $('results').innerHTML = shown.map(({ p, prov, f }) => {
      const best = p === cheapest.p && (ESTIMATES || realOnes.length > 1), stars = ratingFor(p.provider);
      const price = !ESTIMATES && !isReal(f) ? (p.provider === 'taxi' ? '<small>By the meter</small>' : `<button type="button" class="get" data-get="${esc(p.id)}">Get real price<span class="sr"> for ${esc(p.name)}</span></button>`)
        : f.fixed ? money(f.low) : (f.live && f.low === f.high) ? money(f.low, 2) : range(f);
      const { paid, href, copy, attrs } = linkFor(p), wait = state.wait[p.id], cars = carsFor(p, city);
      const kind = f.seen ? 'Price you typed in' : f.live ? 'Live price from ' + prov.name
        : f.fixed ? f.fixed + (city.cc === 'us' ? ', plus tolls and tip' : '')
        : p.surge ? 'App price, changes with demand' : 'Metered taxi';
      const adj = ESTIMATES && f.calib && !f.fixed && !f.live ? `adjusted using ${f.calib.n} ${f.calib.source === 'mine' ? 'of your' : 'rider'} price report${f.calib.n === 1 ? '' : 's'}` : '';
      const sub = [kind, adj, f.night ? city.nightLabel || 'night/weekend tariff' : '', copy ? 'destination copied when you open it' : '', p.type ? (p.provider === 'taxi' ? 'ask for a large one' : `choose it in the app; not offered in every town`) : '', paid ? 'we may earn money if you use this link' : ''].filter(Boolean).join(' · ');
      const reportsTag = ESTIMATES && f.calib && !f.fixed ? `<em class="reports">${f.calib.source === 'mine' ? 'Your reports' : 'Rider reports'} (${f.calib.n})</em>` : '';
      const flag = f.seen ? '<em class="live">Real price</em>' : f.live ? '<em class="live">Live</em>' : reportsTag || ((ESTIMATES && !f.fixed && p.rates === 'sample') ? '<em class="sample">Estimate</em>' : '');
      const ask = f.fixed || (f.live && !f.seen) || (!ESTIMATES && !f.seen && p.provider !== 'taxi') ? '' : `<button type="button" class="report-link" data-report="${esc(p.id)}">${f.seen ? 'Change it' : 'What did it cost?'}</button>`;
      return `<li class="ride${best ? ' best' : ''}">
        ${rideIcon(p)}
        <span class="name"><b>${esc(p.name)}</b><span class="meta">${best ? '<em class="top1">Cheapest</em>' : ''}${p.type === 'fast' ? '<em class="quick">Quicker pickup</em>' : ''}${wait === soonest && wait !== undefined ? '<em class="quick">Soonest</em>' : ''}${flag}<small>${tooSmall(p) ? `too small for ${people} · ` : ''}${wait !== undefined ? `driver in ${wait} min · ` : ''}${seatsOf(p)} seats${stars ? ` · safety ${stars.safety}/5` : ''}</small><small class="cars">${esc(cars.models.length ? cars.models[0] + ' or similar' : cars.kind)}</small>${f.seen ? `<span class="fix">${ask}</span>` : ''}</span></span>
        <span class="price">${price}${each(f) ? `<small class="each">${each(f)}</small>` : ''}</span>
        <a class="go" href="${esc(href)}"${attrs} data-copy="${copy}" data-product="${esc(p.id)}">${esc(prov.cta || 'Open ' + prov.name)}</a>
        <details class="info" data-id="${esc(p.id)}"${openInfo.has(p.id) ? ' open' : ''}><summary>Details<span class="sr"> about ${esc(p.name)}</span></summary>
          <p class="sub">${esc(sub)}</p>
          <p class="sub"><b>${esc(cars.kind)}, ${seatsOf(p)} seats.</b> ${cars.models.length ? `Cars like: ${esc(cars.models.join(', '))}. From <a href="${esc(cars.from[1])}" target="_blank" rel="noopener">${esc(cars.from[0])}</a>.` : 'We found no list of models for this one.'}${p.provider === 'taxi' ? '' : ' The app shows the exact car and number plate once a driver accepts.'}</p>${stars ? `<p class="sub"><b>Safety ${stars.safety}/5, comfort ${stars.comfort}/5</b> (${esc(stars.from)})</p>` : ''}
          <div class="info-links">${f.seen ? '' : ask}<button type="button" class="trust-link report-link" data-trust="${esc(p.provider)}">Safety and reviews</button></div>
        </details>
      </li>`;
    }).join('') + (more ? `<li><button type="button" id="more" class="plain">Show ${more} more</button></li>` : '') + sponsor();

    $('source').textContent = !ESTIMATES ? 'A price here is one you typed in from the app, or an official flat fare. Until you add real prices, rides are listed in the order that is usually cheapest first.' : city.source + (anySample ? ' Rides marked "Estimate" are worked out from typical prices, not from a published price list.' : '');
  }

  // ---- Kind of car ----
  const TYPE_KEY = 'farecheck.type.v1';
  let rideType = 'all';
  try { const v = localStorage.getItem(TYPE_KEY); if (Object.hasOwn(RIDE_TYPES, v)) rideType = v; } catch { }
  // ---- Search in one company's app or all of them, and sorting ----
  let company = 'all', sortBy = 'price', expanded = false;
  const SORTS = { price: 'Sort by price', wait: 'Fastest pickup', comfort: 'Comfort', size: 'Size' };
  function fillCompanies() {
    const here = [...new Set(city.products.map(p => p.provider))];
    if (!here.includes(company)) company = 'all';
    $('company').innerHTML = `<option value="all">All apps</option>` + here.map(id => `<option value="${id}">${id === 'taxi' ? 'Local taxis' : 'Only ' + esc(PROVIDERS[id].name)}</option>`).join('');
    $('company').value = company;
    nameSearch();
  }
  const nameSearch = () => { $('search').textContent = company === 'all' ? 'Search all apps' : company === 'taxi' ? 'Search local taxis' : `Search ${PROVIDERS[company].name}`; };
  $('company').addEventListener('change', () => { company = $('company').value; nameSearch(); renderResults(); });
  // Where "Open" goes: the company's own link with the trip filled in, or its partner link once it pays.
  function linkFor(p) {
    const deal = CONFIG.partnerLinks?.[p.provider], paid = /^https:\/\//.test(deal || ''), prov = PROVIDERS[p.provider];
    const to = paid ? { href: deal, tab: true } : openLink(p.provider, prov.link(state.pickup, state.dropoff), state.pickup, state.dropoff);
    return { paid, ...to, copy: prov.prefills && !paid ? '' : '1',
      attrs: (to.tab || /^https:/.test(to.href) ? ' target="_blank" rel="noopener"' : '') + (to.ask ? ` data-app="${esc(p.provider)}" data-store="${esc(to.store)}"` : '') };
  }
  // ---- Opening an app on an iPhone: ask once if it is there, else the App Store (see js/apps.js) ----
  const HAVE = 'farecheck.apps.v1';
  const have = () => { try { return JSON.parse(localStorage.getItem(HAVE)) || {}; } catch { return {}; } };
  const setHave = (id, yes) => { try { localStorage.setItem(HAVE, JSON.stringify({ ...have(), [id]: yes })); } catch { } };
  let opening = null, openTimer; // { id, href, store }
  function appSheet(tried) {
    const name = PROVIDERS[opening.id].name;
    $('getapp').hidden = false;
    $('getapp-title').textContent = tried ? `Didn\u2019t ${name} open?` : `Do you have ${name} on this phone?`;
    $('getapp-text').textContent = tried ? `You may not have the app yet. You can get it free from ${STORE_NAME}.` : 'We only ask once, so next time it opens straight away.';
    const open = $('getapp-open'), get = $('getapp-store');
    open.textContent = tried ? 'Try again' : `Yes, open ${name}`; open.href = opening.href;
    get.textContent = `${tried ? 'Get' : 'No, get'} ${name} on ${STORE_NAME}`; get.href = opening.store;
    for (const [a, main] of [[open, !tried], [get, tried]]) a.classList.toggle('second', !main);
    (tried ? get : open).focus();
  }
  const closeApp = () => { $('getapp').hidden = true; clearTimeout(openTimer); };
  function watchOpen() { // still looking at this page a moment later: nothing opened
    clearTimeout(openTimer);
    openTimer = setTimeout(() => { if (document.visibilityState === 'visible') appSheet(true); }, 2500);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-app]'); if (!a) return;
    opening = { id: a.dataset.app, href: a.getAttribute('href'), store: a.dataset.store };
    if (have()[opening.id]) return watchOpen();
    e.preventDefault();
    appSheet(false);
  });
  $('getapp-open').addEventListener('click', () => { setHave(opening.id, true); $('getapp').hidden = true; watchOpen(); });
  $('getapp-store').addEventListener('click', () => { setHave(opening.id, false); takePending(); closeApp(); });
  const cancelApp = () => { takePending(); closeApp(); };
  $('getapp-close').addEventListener('click', cancelApp);
  $('getapp').addEventListener('click', e => { if (e.target === $('getapp')) cancelApp(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('getapp').hidden) cancelApp(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') closeApp(); });
  window.addEventListener('pagehide', closeApp);

  function copyDestination() {
    navigator.clipboard?.writeText(state.dropoff.label)
      .then(() => toast('Destination copied. Paste it in the app.'))
      .catch(() => toast('Destination: ' + state.dropoff.label));
  }

  // "Get the real prices": no app can read another app's screen, so this opens each company's app in
  // turn with the trip, the rider types the price it shows, and the list is ranked by those.
  let real = null; // { ids: [product ids], i }
  function startReal() {
    const seen = new Set();
    const ids = (realRows || []).filter(({ p, f }) => p.provider !== 'taxi' && !f.fixed && !seen.has(p.provider) && seen.add(p.provider)).map(({ p }) => p.id);
    if (ids.length) { real = { ids, i: 0 }; openReport(snapshot(ids[0])); }
  }
  function nextReal() {
    if (++real.i < real.ids.length) return openReport(snapshot(real.ids[real.i]));
    const got = real.ids.filter(id => state.seen[id]).length || Object.keys(state.seen).length;
    real = null; closeReport();
    if (!Object.keys(state.wait).length) sortBy = 'price';
    renderResults();
    if (got) toast('Done. The real prices you saw are marked.');
  }
  let realRows = null;

  function renderTypes(rows, lock) {
    realRows = [...rows].sort((a, b) => a.f.mid - b.f.mid);
    const canAsk = !lock && rows.some(({ p, f }) => p.provider !== 'taxi' && !f.fixed);
    const { drive, ...others } = state.modes;
    const quick = Object.entries(others).sort((a, b) => a[1].min - b[1].min)[0];
    const names = { transit: 'public transport', bike: rentalsFor(cityKey, state.modes.bike.min).scooters ? 'a bike or scooter' : 'a bike', walk: 'walking' };
    const tip = rideType === 'fast' && quick[1].min < drive.min ? ` For this trip, ${names[quick[0]]} looks quicker than any car: ${dur(quick[1].min)}.` : '';
    $('types').hidden = $('rides-head').hidden = false;
    $('rides-head').firstElementChild.textContent = `Rides in ${city.name}`; $('rides-head').querySelector('.mark').innerHTML = doodlesFor(cityKey)[0];
    $('types').innerHTML = `<div class="types" role="group" aria-label="Kind of car">${Object.entries(RIDE_TYPES).map(([id, t]) =>
      `<button type="button" data-type="${id}" aria-pressed="${id === rideType}">${esc(t.name)}</button>`).join('')}</div>
      ${RIDE_TYPES[rideType].note + tip ? `<p class="muted type-note">${esc(RIDE_TYPES[rideType].note + tip)}</p>` : ''}
      <div class="sorts" role="group" aria-label="Sort">${Object.entries(SORTS).map(([id, label]) => `<button type="button" data-sort="${id}" aria-label="Sort by ${id === 'wait' ? 'fastest pickup' : id}" aria-pressed="${id === sortBy}">${label}</button>`).join('')}</div>
      ${sortBy === 'wait' && !Object.keys(state.wait).length ? `<p class="muted type-note">Only each app knows how far away its drivers are. ${canAsk ? 'Tap \u201cGet the real prices\u201d, type in the minutes each app shows, and the soonest goes first.' : 'Open the app to see the minutes.'}</p>` : ''}
      ${canAsk ? `<div class="real"><span>${ESTIMATES ? '<b>These are estimates.</b> ' : ''}Open ${company === 'all' ? 'each app' : esc(PROVIDERS[company].name)}, type the price and minutes you see, and we ${ESTIMATES ? 'sort them' : 'put the cheapest first'}.</span><button type="button" id="real">Get the real prices</button></div>` : ''}
      ${lock ? '' : `<div class="people" role="group" aria-label="How many people"><span>${people === 1 ? 'Splitting the fare?' : `<b>${people} people</b>`}</span><button type="button" data-people="-1" aria-label="One person fewer"${people === 1 ? ' disabled' : ''}>−</button><output aria-live="polite">${people}</output><button type="button" data-people="1" aria-label="One person more"${people === 6 ? ' disabled' : ''}>+</button></div>`}`;
  }
  $('types').addEventListener('click', e => {
    const by = e.target.closest('[data-people]');
    if (by) {
      people = Math.min(6, Math.max(1, people + +by.dataset.people)); renderResults();
      const again = $('types').querySelector(`[data-people="${by.dataset.people}"]`); (again.disabled ? $('types').querySelector('[data-people]:not(:disabled)') : again).focus({ preventScroll: true });
      return;
    }
    if (e.target.id === 'real') return Date.now() - unlockedAt > 700 ? startReal() : undefined; // the second tap of a double tap on "unlock" lands here
    const b = e.target.closest('[data-type], [data-sort]'); if (!b) return;
    if (b.dataset.sort) sortBy = b.dataset.sort;
    else { rideType = b.dataset.type; try { localStorage.setItem(TYPE_KEY, rideType); } catch { } }
    expanded = false;
    renderResults();
    $('types').querySelector(b.dataset.sort ? `[data-sort=${sortBy}]` : `[data-type=${rideType}]`).focus({ preventScroll: true });
  });

  // ---- Safety and reviews ----
  // Stars only ever come from riders: everyone's when there is a server (reportsApi), else this phone's own.
  const RATINGS = 'farecheck.ratings.v1';
  const myRatings = () => { try { return JSON.parse(localStorage.getItem(RATINGS)) || {}; } catch { return {}; } };
  let shared = {}, sharedCity = null; // provider -> { safety, comfort, n }
  function ratingFor(provider) {
    const all = sharedCity === cityKey && shared[provider], own = myRatings()[cityKey + ':' + provider];
    return all ? { ...all, from: `${all.n} riders` } : own ? { ...own, from: 'your rating' } : null;
  }
  async function loadRatings() {
    if (!REPORTS_API || sharedCity === cityKey) return;
    const forCity = cityKey;
    try {
      const j = await (await fetch(`${REPORTS_API}/ratings?city=${encodeURIComponent(forCity)}`)).json();
      if (forCity !== cityKey) return;
      shared = j.providers || {}; sharedCity = forCity;
      renderResults();
    } catch { /* server unreachable: only this phone's own ratings */ }
  }
  let rating = null; // provider being looked at
  for (const f of document.querySelectorAll('.stars')) {
    f.insertAdjacentHTML('beforeend', `<div>${[1, 2, 3, 4, 5].map(v => `<label><input type="radio" name="${f.dataset.of}" value="${v}" aria-label="${v} out of 5"><span aria-hidden="true">${v}</span></label>`).join('')}</div>`);
  }
  function openTrust(provider) {
    rating = provider;
    const s = SAFETY[provider], name = PROVIDERS[provider].name, stars = ratingFor(provider), own = myRatings()[cityKey + ':' + provider];
    $('trust-title').textContent = provider === 'taxi' ? 'Safety in a local taxi' : `Safety with ${name}`;
    $('trust-body').innerHTML = (stars ? `<p><b>Safety ${stars.safety}/5, comfort ${stars.comfort}/5</b> (${esc(stars.from)})</p>` : '<p class="muted">No ratings yet.</p>') +
      `<ul class="ticks">${s.features.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` +
      (s.link ? `<p class="muted small">From <a href="${esc(s.link(city.cc))}" target="_blank" rel="noopener">${esc(s.source)}</a>. It can be different in your country, so check in the app.</p>` : '') +
      `<p class="small"><b>Before you get in:</b> check that the number plate${provider === 'taxi' ? ' and licence look real' : ', car and driver match the app'}. In danger, call <a href="tel:${EMERGENCY()}">${EMERGENCY()}</a>.</p>`;
    $('trust-where').textContent = REPORTS_API ? 'Anonymous: only the city, company and stars are kept. Ratings come from riders and are not checked by Farecheck.' : 'Your rating stays on this phone.';
    $('trust-form').reset();
    for (const k of ['safety', 'comfort']) if (own) $('trust-form').elements[k].value = own[k];
    $('trust-error').hidden = true;
    $('trust').hidden = false;
    $('trust').scrollTop = 0;
    $('trust-close').focus({ preventScroll: true });
  }
  const EMERGENCY = () => city.cc === 'us' || city.cc === 'mx' ? '911' : '112';
  const closeTrust = () => { $('trust').hidden = true; rating = null; };
  $('trust-close').addEventListener('click', closeTrust);
  $('trust').addEventListener('click', e => { if (e.target === $('trust')) closeTrust(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('trust').hidden) closeTrust(); });
  $('trust-form').addEventListener('submit', async e => {
    e.preventDefault();
    const el = $('trust-form').elements, r = { safety: +el.safety.value, comfort: +el.comfort.value };
    if (!r.safety || !r.comfort) { $('trust-error').hidden = false; return; }
    const provider = rating, at = cityKey;
    try { localStorage.setItem(RATINGS, JSON.stringify({ ...myRatings(), [at + ':' + provider]: r })); } catch { }
    closeTrust(); renderResults();
    let sent = true;
    if (REPORTS_API) {
      try { sent = (await fetch(`${REPORTS_API}/ratings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ city: at, provider, ...r }) })).ok; } catch { sent = false; }
      if (sent) { sharedCity = null; loadRatings(); }
    }
    toast(!sent ? 'Saved on this phone. It could not be sent right now.' : 'Thanks! Your rating is saved.');
  });

  $('results').addEventListener('click', e => {
    if (e.target.id === 'more') { expanded = true; return renderResults(); }
    const tb = e.target.closest('[data-trust]');
    if (tb) return openTrust(tb.dataset.trust);
    const rb = e.target.closest('.report-link');
    if (rb) return openReport(snapshot(rb.dataset.report));
    const get = e.target.closest('[data-get]');
    if (get) { real = { ids: [get.dataset.get], i: 0 }; return openReport(snapshot(get.dataset.get)); }
    const a = e.target.closest('a.go[data-product]');
    if (a && state.trip) savePending(snapshot(a.dataset.product)); // ask what it cost when the rider comes back
    if (!a || !a.dataset.copy || !state.dropoff) return;
    copyDestination();
  });

  // ---- "What did it cost?" price reports ----
  // After a rider opens a ride app and comes back, ask what price it showed. Reports correct the
  // estimates: shared through your server (reportsApi), or only on this phone when there's no server.
  const REPORTS_API = (CONFIG.reportsApi || '').replace(/\/$/, '');
  const SHARED_MIN = 5; // the server applies its own minimum too
  const mine = {
    key: 'farecheck.reports.v1',
    load() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch { return []; } },
    add(r) { try { localStorage.setItem(this.key, JSON.stringify([...this.load(), r].slice(-300))); } catch { } }
  };
  let calib = {}; // productId -> { factor, n, source: 'shared' | 'mine' }

  async function loadCalibration() {
    loadRatings();
    const forCity = cityKey;
    let next = {};
    if (REPORTS_API) {
      try {
        const j = await (await fetch(`${REPORTS_API}/calibration?city=${encodeURIComponent(forCity)}`)).json();
        for (const [id, c] of Object.entries(j.products || {})) if (c.n >= SHARED_MIN && c.factor > 0) next[id] = { factor: c.factor, n: c.n, source: 'shared' };
      } catch { /* server unreachable: no correction */ }
    } else {
      for (const [id, c] of Object.entries(calibrate(mine.load().filter(r => r.city === forCity), 1))) next[id] = { ...c, source: 'mine' };
    }
    if (forCity !== cityKey) return;
    calib = next;
    renderResults();
  }

  // What we need to know later about the trip a rider is pricing
  function snapshot(productId) {
    const t = state.trip;
    return { city: cityKey, product: productId, km: t.km, min: t.min, demand: $('demand').value, at: Date.now(), trip: tripKey(),
      fixed: !!estimateFare(city, city.products.find(p => p.id === productId), t, 'normal', new Date()).fixed };
  }
  const PENDING = 'farecheck.pending.v1';
  function savePending(s) { if (!s.fixed) try { localStorage.setItem(PENDING, JSON.stringify(s)); } catch { } }
  function takePending() {
    try { const s = JSON.parse(localStorage.getItem(PENDING)); localStorage.removeItem(PENDING); return s; } catch { return null; }
  }
  function checkPending() {
    if (document.visibilityState === 'hidden' || !$('report').hidden || !$('getapp').hidden) return;
    let s; try { s = JSON.parse(localStorage.getItem(PENDING)); } catch { }
    if (!s) return;
    const age = Date.now() - s.at;
    if (age < 1500) return;                      // the tap itself, not a return
    takePending();
    if (age < 45 * 60e3 && s.city === cityKey) openReport(s);
  }
  document.addEventListener('visibilitychange', checkPending);
  window.addEventListener('focus', checkPending);

  let reporting = null;
  function openReport(s) {
    const prod = city.products.find(p => p.id === s.product);
    if (!prod || s.fixed) return;
    reporting = s;
    const prov = PROVIDERS[prod.provider];
    $('report-title').textContent = prov.ask || `What price did ${prov.name} show you?`;
    $('report-trip').textContent = `For this trip: ${dist(s.km)}, about ${Math.round(s.min)} min. ${ESTIMATES ? `Your answer makes the estimates more accurate${REPORTS_API ? ' for everyone' : ' on this phone'}.` : 'The cheapest real price goes first.'}`;
    // One look at the app shows the price of all its rides, so they can all be typed in together
    const now = state.trip && s.trip === tripKey(), flat = p => now && estimateFare(city, p, state.trip, 'normal', new Date()).fixed;
    const rides = [prod, ...city.products.filter(p => p.provider === prod.provider && p.id !== prod.id && !flat(p))];
    $('report-rows').innerHTML = rides.map((p, i) => `<div class="ask" data-id="${esc(p.id)}"><span>${esc(p.name)}</span>
      <input class="ask-price"${i ? '' : ' id="report-price"'} type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-label="Price for ${esc(p.name)}" value="${now && state.seen[p.id] || ''}">
      <input class="ask-wait"${i ? '' : ' id="report-wait"'} type="text" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="–" aria-label="Minutes until ${esc(p.name)} arrives" value="${now ? state.wait[p.id] ?? '' : ''}"></div>`).join('');
    const step = real && real.ids[real.i] === s.product;
    if (!step) real = null;
    $('report-open').hidden = !step;
    $('report-skip').textContent = step ? 'Skip' : 'Didn\u2019t check';
    $('report-send').textContent = step ? (real.i + 1 < real.ids.length ? 'Next' : 'Finish') : 'Send';
    if (step) {
      const { href, copy, tab, ask, store } = linkFor(prod), open = $('report-open');
      $('report-title').textContent = real.ids.length > 1 ? `${real.i + 1} of ${real.ids.length}: ${prov.name}` : `Real price from ${prov.name}`;
      $('report-trip').textContent = `${copy ? 'Your destination is copied, so you can paste it in the app.' : 'Your trip is already filled in.'} Look at the prices, come back, and type in the ones you want to compare.`;
      if (ask) { open.dataset.app = prod.provider; open.dataset.store = store; } else delete open.dataset.app;
      if (tab || /^https:/.test(href)) open.target = '_blank'; else open.removeAttribute('target');
      $('report-open').textContent = `Open ${prov.name}`; $('report-open').href = href; $('report-open').dataset.copy = copy; $('report-open').dataset.product = prod.id;
    }
    $('report-cur').textContent = new Intl.NumberFormat(undefined, { style: 'currency', currency: city.currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(x => x.type === 'currency').value;
    $('report-error').hidden = true;
    $('report').hidden = false;
    setTimeout(() => $(step ? 'report-open' : 'report-price').focus(), 50); // no keyboard over the Open button
  }
  function closeReport() { $('report').hidden = true; reporting = null; real = null; }
  $('report-skip').addEventListener('click', () => real ? nextReal() : closeReport());
  $('report-open').addEventListener('click', () => { if ($('report-open').dataset.copy) copyDestination(); });
  $('report').addEventListener('click', e => { if (e.target === $('report')) closeReport(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('report').hidden) closeReport(); });

  $('report-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!reporting) return;
    // "12,40" and "12.40" are decimals; "4,290" and "4 290" are thousands
    const number = v => parseFloat(v.replace(/[^\d.,]/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'));
    const perEuro = currencyInfo(city.currency).perEuro, when = new Date(reporting.at), now = state.trip && reporting.trip === tripKey();
    const fail = (input, text) => { $('report-error').textContent = text; $('report-error').hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); };
    const rows = [...$('report-rows').children].map(el => ({ prod: city.products.find(p => p.id === el.dataset.id), priceBox: el.querySelector('.ask-price'), waitBox: el.querySelector('.ask-wait') }));
    for (const r of rows) { r.priceBox.removeAttribute('aria-invalid'); r.waitBox.removeAttribute('aria-invalid'); }
    const filled = rows.filter(r => r.priceBox.value.trim() || r.waitBox.value.trim() || (now && state.seen[r.prod.id]));
    if (!filled.length) return fail(rows[0].priceBox, 'Enter the price as a number, for example 12.40');
    const reports = [];
    for (const r of filled) {
      const text = r.priceBox.value.trim(), typed = r.waitBox.value.trim();
      r.minutes = parseInt(typed, 10);
      if (typed && !(r.minutes >= 0 && r.minutes <= 120)) return fail(r.waitBox, 'Enter the minutes as a number, for example 5, or leave them empty.');
      if (!text) continue;
      r.price = number(text);
      if (!(r.price >= perEuro && r.price <= 1000 * perEuro)) return fail(r.priceBox, 'Enter the price as a number, for example 12.40');
      const base = estimateFare(city, r.prod, { km: reporting.km, min: reporting.min }, 'normal', when).base, ratio = r.price / base;
      // An unusual price is checked once; if the rider sends it again, it is what the app showed
      const usual = ratio >= 0.3 && ratio <= 4, odd = reporting.odd ||= {};
      if (!usual && odd[r.prod.id] !== r.price) { odd[r.prod.id] = r.price; return fail(r.priceBox, `${r.prod.name}: that price is far from what this trip normally costs. Check it was for this trip. If it is right, send it again.`); }
      if (usual && !(now && state.seen[r.prod.id] === r.price)) reports.push({ city: reporting.city, product: r.prod.id, price: r.price, base, ratio, km: reporting.km, min: reporting.min, demand: reporting.demand, hour: when.getHours(), weekday: when.getDay() });
    }
    if (now) for (const r of filled) {
      if (r.price) state.seen[r.prod.id] = r.price; else delete state.seen[r.prod.id];
      if (r.waitBox.value.trim()) state.wait[r.prod.id] = r.minutes; else delete state.wait[r.prod.id];
    }
    const inSteps = !!real;
    if (inSteps) nextReal(); else closeReport();
    renderResults();
    if (!reports.length) return; // unusual prices are kept for this trip, not used to work anything out
    reports.forEach(r => mine.add(r));
    let sent = !REPORTS_API;
    if (REPORTS_API) {
      try {
        const all = await Promise.all(reports.map(r => fetch(`${REPORTS_API}/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) })));
        sent = all.every(r => r.ok);
      } catch { sent = false; }
    }
    if (!inSteps) toast(sent ? ESTIMATES ? 'Thanks! Your price helps make the estimates more accurate.' : 'Saved. That is the price you saw.' : 'Saved on this phone. It could not be sent right now.');
    loadCalibration();
  });

  // ---- Small UI helpers ----
  function hint() {
    const role = !state.pickup ? 'pickup' : !state.dropoff ? 'dropoff' : null;
    $('hint').textContent = role === 'pickup' ? 'Tap the map to drop your pickup pin, or search above.'
      : role === 'dropoff' ? 'Now tap the map or search to set your destination.'
      : 'Drag either pin to fine-tune the exact spot.';
  }

  let toastTimer;
  function toast(msg, ms = 2600) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms);
  }

  // ---- Installable app: cache the app shell so it opens instantly and offline ----
  if (!NATIVE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch { /* not allowed here */ }
  }

  if (!ESTIMATES) $('demand').closest('.field').hidden = true; // only changes estimates
  else $('note-text').textContent = 'Prices are estimates, shown as a range because app prices change with demand. The exact price is in each app.';
  starState('pickup'); starState('dropoff');
  fillCompanies();
  hint();
  loadCalibration();
  checkPending();
  startCredits();
  if (!openShared()) quickPicks();
  document.documentElement.dataset.ready = '';
  // Find the rider straight away if they have used "My location" before, or already allow it here
  (async () => {
    let ok = false;
    try { ok = localStorage.getItem(LOCATE) === '1'; } catch { }
    try { ok = (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted' || ok; } catch { }
    if (ok && !CONFIG.demo && !state.pickup && !$('pickup').value.trim()) locate(true);
  })();
})();
