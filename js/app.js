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
  const slim = p => ({ lat: p.lat, lng: p.lng, label: p.label, city: cityKey });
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
  function storedFor(q) {
    const split = p => { const [main, ...rest] = p.label.split(', '); return { ...p, main, rest: rest.join(', ') }; };
    const ok = p => p.city === cityKey && (!q || p.label.toLowerCase().includes(q.toLowerCase()));
    const fav = places.fav.filter(ok).map(p => ({ ...split(p), tag: 'Saved' }));
    const rec = places.recent.filter(p => ok(p) && !isFav(p)).map(p => ({ ...split(p), tag: 'Recent' }));
    return [...fav, ...rec].slice(0, 6);
  }

  let cityKey = Object.keys(CITIES)[0];
  try { cityKey = CITIES[localStorage.getItem('farecheck.city')] ? localStorage.getItem('farecheck.city') : cityKey; } catch { }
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
  const view = await B.createMap($('map'), city.center, 13);
  view.onClick((lat, lng) => {
    const role = !state.pickup ? 'pickup' : !state.dropoff ? 'dropoff' : state.active;
    placeAt(role, lat, lng);
  });

  // ---- Points ----
  function setPoint(role, pt, recalc = true) {
    state[role] = pt;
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
    setPoint(role, pt);
    const label = await B.reverse(pt.lat, pt.lng);
    if (label && state[role] === pt) { pt.label = label; $(role).value = label; starState(role); renderResults(); }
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
    const showStored = q => { items = storedFor(q); sel = -1; draw(); };
    const choose = async it => {
      close();
      if (it.resolve) { // Google suggestions get their coordinates only when picked
        try { it = { ...it, ...await it.resolve() }; } catch { return toast('Could not find that place. Try another search.'); }
      }
      setPoint(role, { lat: it.lat, lng: it.lng, label: it.label });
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
          const found = await B.search(q, { bbox: city.bbox, center: view.center(), signal: ctrl.signal });
          items = [...storedFor(q).slice(0, 2), ...found.filter(f => !storedFor(q).slice(0, 2).some(s => s.label === f.label || same(s, f)))].slice(0, 7);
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
  citySel.innerHTML = Object.entries(CITIES).map(([k, c]) => `<option value="${k}">${esc(c.name)}</option>`).join('');
  citySel.value = cityKey;
  citySel.addEventListener('change', () => {
    cityKey = citySel.value; city = CITIES[cityKey];
    try { localStorage.setItem('farecheck.city', cityKey); } catch { }
    setPoint('pickup', null, false); setPoint('dropoff', null);
    view.setView(city.center, 13);
    loadCalibration();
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

  async function update() {
    hint();
    view.clearRoute();
    state.trip = null; state.live = {}; state.modes = null;
    if (!(state.pickup && state.dropoff)) { $('summary').innerHTML = ''; $('results').innerHTML = ''; return; }

    const seq = ++routeSeq;
    const a = state.pickup, b = state.dropoff;
    $('summary').innerHTML = '<p class="loading">Working out the routes…</p>';
    $('results').innerHTML = '';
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
  const money = (v, dp = 0) => new Intl.NumberFormat(undefined, { style: 'currency', currency: city.currency, maximumFractionDigits: dp, minimumFractionDigits: dp }).format(v);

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
  const range = f => { const lo = Math.floor(f.low), hi = Math.ceil(f.high); return lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`; };

  function modeList(best) {
    const m = state.modes, tr = city.transit, mm = city.micromobility;
    const tFare = m.transit.fare && m.transit.fare.currency === city.currency ? m.transit.fare.amount : tr.fare(m.transit.km);
    const scoot = mm.unlock + mm.perMin * m.bike.min;
    return [
      { id: 'ride', name: 'Taxi or ride', r: m.drive, color: '#0b5d63', low: best.f.low,
        price: best.f.fixed ? money(best.f.low) : best.f.live && best.f.low === best.f.high ? money(best.f.low, 2) : range(best.f),
        detail: `Cheapest option is ${best.p.name}. ${m.drive.km.toFixed(1)} km by road, ${m.drive.traffic ? 'with live traffic' : 'with typical traffic'}. All ride prices are below.` },
      { id: 'transit', name: tr.name, r: m.transit, color: '#7a3db8', low: tFare, price: money(tFare, 2),
        detail: [m.transit.lines?.length ? `Lines: ${m.transit.lines.join(', ')}.` : '',
          m.transit.estimate ? 'Journey time is an estimate (walk to the stop, wait, ride); add a Google Maps key for real timetables.' : '',
          m.transit.fare ? 'Fare from Google.' : tr.note].filter(Boolean).join(' ') },
      { id: 'scooter', name: 'Scooter or e\u2011bike', r: m.bike, color: '#c2410c', low: scoot, price: money(scoot, 2),
        detail: `Shared scooter or e-bike at about ${money(mm.unlock, 2)} to unlock plus ${money(mm.perMin, 2)} a minute (sample rate; varies by company). Uses the cycling route.` },
      { id: 'bike', name: 'Own bike', r: m.bike, color: '#2a7d3f', low: 0, price: 'Free', detail: `${m.bike.km.toFixed(1)} km on a cycling route.` },
      { id: 'walk', name: 'Walk', r: m.walk, color: '#6b7280', dashed: true, low: 0, price: 'Free', detail: `${m.walk.km.toFixed(1)} km on foot.` }
    ];
  }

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
      `<h2 class="section">Ride prices</h2>`;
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
      const lo = Math.floor(f.low), hi = Math.ceil(f.high);
      const price = f.fixed ? money(f.low) : (f.live && f.low === f.high) ? money(f.low, 2) : lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`;
      const href = prov.link(state.pickup, state.dropoff);
      const kind = f.live ? 'Live price from ' + prov.name
        : f.fixed ? f.fixed + ', no extras'
        : p.surge ? 'App price, changes with demand' : 'Metered taxi';
      const adj = f.calib && !f.fixed && !f.live ? `adjusted using ${f.calib.n} ${f.calib.source === 'mine' ? 'of your' : 'rider'} price report${f.calib.n === 1 ? '' : 's'}` : '';
      const sub = [kind, adj, f.night ? 'night/weekend tariff' : '', prov.prefills ? '' : 'destination copied when you open it'].filter(Boolean).join(' · ');
      const reportsTag = f.calib && !f.fixed ? `<em class="reports">${f.calib.source === 'mine' ? 'Your reports' : 'Rider reports'} (${f.calib.n})</em>` : '';
      const flag = f.live ? '<em class="live">Live</em>' : reportsTag || ((!f.fixed && p.rates === 'sample') ? '<em class="sample">Sample rate</em>' : '');
      return `<li class="ride${i === 0 ? ' best' : ''}">
        <span class="badge" style="background:${prov.color}">${esc(prov.name[0])}</span>
        <span class="name">${esc(p.name)}${i === 0 ? '<em>Cheapest</em>' : ''}${flag}</span>
        <span class="price">${price}</span>
        <span class="bar"><i style="left:${(f.low / max * 100).toFixed(1)}%;right:${(100 - f.high / max * 100).toFixed(1)}%"></i></span>
        <a class="go" href="${esc(href)}" target="_blank" rel="noopener" data-copy="${prov.prefills ? '' : '1'}" data-product="${esc(p.id)}">Open ${esc(prov.name)}</a>
        <span class="sub">${esc(sub)}${f.fixed || f.live ? '' : ` <button type="button" class="report-link" data-report="${esc(p.id)}">What did it cost?</button>`}</span>
      </li>`;
    }).join('');

    $('source').textContent = city.source + (anySample ? ' Rides marked "Sample rate" use placeholder rates until real ones are added.' : '');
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
    $('report-title').textContent = `What price did ${prov.name} show you?`;
    $('report-trip').textContent = `For this trip: ${s.km.toFixed(1)} km, about ${Math.round(s.min)} min. Your answer makes the estimates more accurate for everyone.`;
    $('report-product').innerHTML = city.products.filter(p => p.provider === prod.provider)
      .map(p => `<option value="${esc(p.id)}"${p.id === prod.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
    $('report-cur').textContent = new Intl.NumberFormat(undefined, { style: 'currency', currency: city.currency }).formatToParts(0).find(x => x.type === 'currency').value;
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
    const price = parseFloat($('report-price').value.replace(',', '.').replace(/[^\d.]/g, ''));
    const prod = city.products.find(p => p.id === $('report-product').value);
    const when = new Date(reporting.at);
    const base = estimateFare(city, prod, { km: reporting.km, min: reporting.min }, 'normal', when).base;
    const ratio = price / base;
    if (!(price >= 1 && price <= 500) || !(ratio >= 0.3 && ratio <= 4)) {
      $('report-error').textContent = price >= 1 && price <= 500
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
