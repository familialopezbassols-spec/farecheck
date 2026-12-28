(async () => {
  const CONFIG = window.FARECHECK_CONFIG || {};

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
    return [...fav, ...rec].slice(0, 6);
  }

  let cityKey = 'madrid';
  try { cityKey = regionForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { }
  try { if (CITIES[localStorage.getItem('farecheck.city')]) cityKey = localStorage.getItem('farecheck.city'); } catch { }
  let city = CITIES[cityKey];
  const state = { pickup: null, dropoff: null, active: 'pickup', trip: null, live: {} };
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
  async function placeAt(role, lat, lng) {
    const pt = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), label: 'Dropped pin' };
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
  function setRegion(key) {
    if (key === cityKey) return;
    cityKey = key; city = CITIES[key];
    $('city').value = key;
    try { localStorage.setItem('farecheck.city', key); } catch { }
    calib = {};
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

    const draw = () => {
      list.innerHTML = items.map((it, i) =>
        `<li role="option" data-i="${i}" aria-selected="${i === sel}">${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}${esc(it.main)}${it.rest ? `<small>${esc(it.rest)}</small>` : ''}</li>`).join('');
    };
    const close = () => { items = []; sel = -1; draw(); };
    const showStored = q => { items = storedFor(q, role); sel = -1; draw(); };
    const choose = async it => {
      close();
      if (it.resolve) { // Google suggestions get their coordinates only when picked
        try { it = { ...it, ...await it.resolve() }; } catch { return toast('Could not find that place. Try another search.'); }
      }
      setPoint(role, { lat: it.lat, lng: it.lng, label: it.label, cc: it.cc });
      if (!(state.pickup && state.dropoff)) view.setView([it.lat, it.lng], 16);
      if (role === 'pickup' && !state.dropoff) $('dropoff').focus();
    };

    input.addEventListener('focus', () => { state.active = role; hint(); if (!input.value.trim()) showStored(''); });
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 3) return showStored(q);
      timer = setTimeout(async () => {
        ctrl?.abort(); ctrl = new AbortController();
        try {
          const other = state[role === 'pickup' ? 'dropoff' : 'pickup'];
          const found = await B.search(q, { center: other || view.center(), near: !!other, signal: ctrl.signal });
          const stored = storedFor(q, role).slice(0, 2);
          items = [...stored, ...found.filter(f => !stored.some(s => s.label === f.label || same(s, f)))].slice(0, 7);
          sel = -1; draw();
        } catch (e) { if (e.name !== 'AbortError') showStored(q); }
      }, 300);
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && items.length) { sel = (sel + 1) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp' && items.length) { sel = (sel - 1 + items.length) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (items.length) choose(items[Math.max(sel, 0)]); }
      else if (e.key === 'Escape') close();
    });
    input.addEventListener('blur', () => setTimeout(() => {
      close();
      if (!input.value.trim() && state[role]) setPoint(role, null); // cleared field removes the pin
      else if (state[role] && input.value !== state[role].label) input.value = state[role].label; // keep the label in step with the pin
    }, 150));
    list.addEventListener('mousedown', e => {
      const li = e.target.closest('li'); if (!li) return;
      e.preventDefault(); choose(items[+li.dataset.i]);
    });
  }

  $('trip').addEventListener('submit', e => e.preventDefault());

  $('swap').addEventListener('click', () => {
    const a = state.pickup, b = state.dropoff;
    setPoint('pickup', null, false); setPoint('dropoff', null, false);
    setPoint('pickup', b, false); setPoint('dropoff', a);
  });

  // Inside the iOS/Android app, use Capacitor's native location (proper permission prompt);
  // in a browser, use the standard web API.
  const NATIVE = !!window.Capacitor?.isNativePlatform?.();
  const NativeGeo = NATIVE && window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin('Geolocation') : null;
  function getPosition() {
    const opts = { enableHighAccuracy: true, timeout: 10000 };
    if (NativeGeo) return NativeGeo.getCurrentPosition(opts);
    if (!navigator.geolocation) return Promise.reject(new Error('unavailable'));
    return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, opts));
  }
  $('locate').addEventListener('click', async () => {
    toast('Finding you…');
    try {
      const p = await getPosition();
      placeAt('pickup', p.coords.latitude, p.coords.longitude);
      view.setView([p.coords.latitude, p.coords.longitude], 16);
    } catch {
      toast('Could not get your location. Allow location for Farecheck, or search or tap the map instead.');
    }
  });

  $('demand').addEventListener('change', renderResults);

  const citySel = $('city');
  const byName = (a, b) => a[1].name.localeCompare(b[1].name);
  const options = list => list.sort(byName).map(([k, c]) => `<option value="${k}">${esc(c.name)}</option>`).join('');
  const all = Object.entries(CITIES);
  citySel.innerHTML =
    `<optgroup label="Cities in Europe">${options(all.filter(([, c]) => !c.country && c.cc !== 'us'))}</optgroup>
     <optgroup label="Cities in the United States">${options(all.filter(([, c]) => !c.country && c.cc === 'us'))}</optgroup>
     <optgroup label="Anywhere else in…">${options(all.filter(([, c]) => c.country))}</optgroup>`;
  citySel.value = cityKey;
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

  const NOT_COVERED = 'No prices for this pickup yet. Farecheck covers Europe and the United States.';
  const MAX_KM = 300; // straight line; beyond this a ride comparison makes no sense
  const message = text => { $('summary').innerHTML = `<p class="notice">${esc(text)}</p>`; $('results').innerHTML = ''; $('source').textContent = ''; };

  async function update() {
    hint();
    view.clearRoute();
    state.trip = null; state.live = {}; state.modes = null;
    const seq = ++routeSeq;
    const a = state.pickup, b = state.dropoff;
    if (!(a && b)) {
      $('summary').innerHTML = ''; $('results').innerHTML = '';
      if (a && !await followPickup(a, seq) && seq === routeSeq) message(NOT_COVERED); // also shows the right city early
      return;
    }
    $('summary').innerHTML = '<p class="loading">Working out the routes…</p>';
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
    fetchLive(seq);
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
    walk: svg('<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3M12 15l-1.2-5.5L15 11l3 1M10.8 9.5 8 12.5"/>')
  };
  const dur = m => { const t = Math.max(1, Math.round(m)); return t < 60 ? `${t} min` : `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}`; };
  const bounds = f => { const s = currencyInfo(city.currency).step; return [Math.floor(f.low / s) * s, Math.ceil(f.high / s) * s]; };
  const range = f => { const [lo, hi] = bounds(f); return lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`; };

  function modeList(best) {
    const m = state.modes, tr = city.transit, mm = city.micromobility;
    const tFare = m.transit.fare && m.transit.fare.currency === city.currency ? m.transit.fare.amount : tr.fare(m.transit.km);
    const farTransit = !m.transit.fare && m.transit.km > 45; // past a city ticket: regional trains cost more
    const tPrice = farTransit ? 'Varies' : tFare === 0 ? 'Free' : (m.transit.fare || tr.rates === 'official' ? '' : '~') + money(tFare, 2);
    const scoot = mm.unlock + mm.perMin * m.bike.min;
    return [
      { id: 'ride', name: 'Taxi or ride', r: m.drive, color: '#0b5d63', low: best.f.low,
        price: best.f.fixed ? money(best.f.low) : best.f.live && best.f.low === best.f.high ? money(best.f.low, 2) : range(best.f),
        detail: `Cheapest option is ${best.p.name}. ${dist(m.drive.km)} by road, ${m.drive.traffic ? 'with live traffic' : 'with typical traffic'}. All ride prices are below.` },
      { id: 'transit', name: tr.name, r: m.transit, color: '#7a3db8', low: tFare, price: tPrice,
        detail: [m.transit.lines?.length ? `Lines: ${m.transit.lines.join(', ')}.` : '',
          m.transit.estimate ? 'Journey time is an estimate (walk to the stop, wait, ride); add a Google Maps key for real timetables.' : '',
          m.transit.fare ? 'Fare from Google.' : farTransit ? 'A trip this long needs a regional train or bus. Check the local company for the price.' : tr.note].filter(Boolean).join(' ') },
      { id: 'scooter', name: 'Scooter or e\u2011bike', r: m.bike, color: '#c2410c', low: scoot, price: money(scoot, 2),
        detail: `Shared scooter or e-bike at about ${money(mm.unlock, 2)} to unlock plus ${money(mm.perMin, 2)} a minute (sample rate; varies by company). Uses the cycling route.` },
      { id: 'bike', name: 'Own bike', r: m.bike, color: '#2a7d3f', low: 0, price: 'Free', detail: `${dist(m.bike.km)} on a cycling route.` },
      { id: 'walk', name: 'Walk', r: m.walk, color: '#6b7280', dashed: true, low: 0, price: 'Free', detail: `${dist(m.walk.km)} on foot.` }
    ];
  }

  const m150 = () => state.trip.km > 150;
  function renderModes(best) {
    const list = modeList(best);
    const fastest = list.reduce((a, b) => b.r.min < a.r.min ? b : a);
    const sel = list.find(x => x.id === state.mode) || list[0];
    const key = sel.id + ':' + routeSeq;
    if (state.drawn !== key) { view.drawRoute(sel.r.coords, sel.dashed || !sel.r.exact, sel.color); state.drawn = key; }
    $('summary').innerHTML =
      `<h2 class="section">Ways to get there</h2>
      <div class="modes" role="tablist" aria-label="Ways to travel">${list.map(x => `
        <button type="button" role="tab" class="mode${x === sel ? ' on' : ''}" data-mode="${x.id}" aria-selected="${x === sel}" style="--c:${x.color}">
          ${ICONS[x.id]}<b>${dur(x.r.min)}</b><span class="mp">${esc(x.price)}</span><span class="mn">${esc(x.name)}</span>${x === fastest ? '<em>Fastest</em>' : ''}
        </button>`).join('')}</div>
      <p class="mode-detail"><b>${esc(sel.name)}: ${esc(dur(sel.r.min))}, ${esc(sel.price)}.</b> ${esc(sel.detail)}</p>` +
      (sel.r.exact || sel.r.estimate ? '' : '<p class="warn">Route service unavailable, so this distance is estimated from a straight line.</p>') +
      `<h2 class="section">Ride prices in ${esc(city.name)}</h2>` +
      (m150() ? '<p class="warn">This is a long trip. Many drivers and apps won\u2019t take it, or will agree a price first.</p>' : '');
  }

  $('summary').addEventListener('click', e => {
    const b = e.target.closest('.mode');
    if (!b) return;
    state.mode = b.dataset.mode;
    renderResults();
  });

  function renderResults() {
    const t = state.trip;
    if (!t) return;
    const demand = $('demand').value, now = new Date();
    const rows = city.products
      .map(p => {
        const live = state.live[p.id];
        const c = calib[p.id];
        const f = live && isFinite(live.low) && isFinite(live.high)
          ? { low: +live.low, high: +live.high, mid: (+live.low + +live.high) / 2, live: true }
          : { ...estimateFare(city, p, t, demand, now, c ? c.factor : 1), calib: c };
        return { p, prov: PROVIDERS[p.provider], f };
      })
      .sort((a, b) => a.f.mid - b.f.mid);
    const max = Math.max(...rows.map(r => r.f.high));
    const anySample = rows.some(r => !r.f.live && !r.f.fixed && !r.f.calib && r.p.rates === 'sample');

    renderModes(rows[0]);

    $('results').innerHTML = rows.map(({ p, prov, f }, i) => {
      const price = f.fixed ? money(f.low) : (f.live && f.low === f.high) ? money(f.low, 2) : range(f);
      const href = prov.link(state.pickup, state.dropoff);
      const kind = f.live ? 'Live price from ' + prov.name
        : f.fixed ? f.fixed + (city.cc === 'us' ? ', plus tolls and tip' : '')
        : p.surge ? 'App price, changes with demand' : 'Metered taxi';
      const adj = f.calib && !f.fixed && !f.live ? `adjusted using ${f.calib.n} ${f.calib.source === 'mine' ? 'of your' : 'rider'} price report${f.calib.n === 1 ? '' : 's'}` : '';
      const sub = [kind, adj, f.night ? city.nightLabel || 'night/weekend tariff' : '', prov.prefills ? '' : 'destination copied when you open it'].filter(Boolean).join(' · ');
      const reportsTag = f.calib && !f.fixed ? `<em class="reports">${f.calib.source === 'mine' ? 'Your reports' : 'Rider reports'} (${f.calib.n})</em>` : '';
      const flag = f.live ? '<em class="live">Live</em>' : reportsTag || ((!f.fixed && p.rates === 'sample') ? '<em class="sample">Estimate</em>' : '');
      return `<li class="ride${i === 0 ? ' best' : ''}">
        <span class="badge" style="background:${prov.color}">${esc(prov.badge || prov.name[0])}</span>
        <span class="name">${esc(p.name)}${i === 0 ? '<em>Cheapest</em>' : ''}${flag}</span>
        <span class="price">${price}</span>
        <span class="bar"><i style="left:${(f.low / max * 100).toFixed(1)}%;right:${(100 - f.high / max * 100).toFixed(1)}%"></i></span>
        <a class="go" href="${esc(href)}" target="_blank" rel="noopener" data-copy="${prov.prefills ? '' : '1'}" data-product="${esc(p.id)}">${esc(prov.cta || 'Open ' + prov.name)}</a>
        <span class="sub">${esc(sub)}${f.fixed || f.live ? '' : ` <button type="button" class="report-link" data-report="${esc(p.id)}">What did it cost?</button>`}</span>
      </li>`;
    }).join('');

    $('source').textContent = city.source + (anySample ? ' Rides marked "Estimate" are worked out from typical prices, not from a published price list.' : '');
  }

  $('results').addEventListener('click', e => {
    const rb = e.target.closest('.report-link');
    if (rb) return openReport(snapshot(rb.dataset.report));
    const a = e.target.closest('a.go');
    if (a && state.trip) savePending(snapshot(a.dataset.product)); // ask what it cost when the rider comes back
    if (!a || !a.dataset.copy || !state.dropoff) return;
    navigator.clipboard?.writeText(state.dropoff.label)
      .then(() => toast('Destination copied. Paste it in the app.'))
      .catch(() => toast('Destination: ' + state.dropoff.label));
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
    return { city: cityKey, product: productId, km: t.km, min: t.min, demand: $('demand').value, at: Date.now(),
      fixed: !!estimateFare(city, city.products.find(p => p.id === productId), t, 'normal', new Date()).fixed };
  }
  const PENDING = 'farecheck.pending.v1';
  function savePending(s) { if (!s.fixed) try { localStorage.setItem(PENDING, JSON.stringify(s)); } catch { } }
  function takePending() {
    try { const s = JSON.parse(localStorage.getItem(PENDING)); localStorage.removeItem(PENDING); return s; } catch { return null; }
  }
  function checkPending() {
    if (document.visibilityState === 'hidden' || !$('report').hidden) return;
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
    $('report-trip').textContent = `For this trip: ${dist(s.km)}, about ${Math.round(s.min)} min. Your answer makes the estimates more accurate for everyone.`;
    $('report-product').innerHTML = city.products.filter(p => p.provider === prod.provider)
      .map(p => `<option value="${esc(p.id)}"${p.id === prod.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
    $('report-cur').textContent = new Intl.NumberFormat(undefined, { style: 'currency', currency: city.currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(x => x.type === 'currency').value;
    $('report-price').value = '';
    $('report-error').hidden = true;
    $('report').hidden = false;
    setTimeout(() => $('report-price').focus(), 50);
  }
  function closeReport() { $('report').hidden = true; reporting = null; }
  $('report-skip').addEventListener('click', closeReport);
  $('report').addEventListener('click', e => { if (e.target === $('report')) closeReport(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('report').hidden) closeReport(); });

  $('report-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!reporting) return;
    // "12,40" and "12.40" are decimals; "4,290" and "4 290" are thousands
    const price = parseFloat($('report-price').value.replace(/[^\d.,]/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'));
    const perEuro = currencyInfo(city.currency).perEuro, possible = price >= perEuro && price <= 1000 * perEuro;
    const prod = city.products.find(p => p.id === $('report-product').value);
    const when = new Date(reporting.at);
    const base = estimateFare(city, prod, { km: reporting.km, min: reporting.min }, 'normal', when).base;
    const ratio = price / base;
    if (!possible || !(ratio >= 0.3 && ratio <= 4)) {
      $('report-error').textContent = possible
        ? 'That price is far from what this trip normally costs. Check it was for this trip.'
        : 'Enter the price as a number, for example 12.40';
      $('report-error').hidden = false;
      return;
    }
    const report = { city: reporting.city, product: prod.id, price, base, ratio, km: reporting.km, min: reporting.min,
      demand: reporting.demand, hour: when.getHours(), weekday: when.getDay() };
    closeReport();
    mine.add(report);
    let sent = !REPORTS_API;
    if (REPORTS_API) {
      try {
        const res = await fetch(`${REPORTS_API}/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(report) });
        sent = res.ok;
      } catch { sent = false; }
    }
    toast(sent ? 'Thanks! Your price helps make the estimates more accurate.' : 'Saved on this phone. It could not be sent right now.');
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
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
  }

  // ---- Installable app: cache the app shell so it opens instantly and offline ----
  if (!NATIVE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch { /* not allowed here */ }
  }

  starState('pickup'); starState('dropoff');
  hint();
  loadCalibration();
  checkPending();
})();
