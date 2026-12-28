/*
 * Credits: 1 credit = 1 taxi and ride price search. Walking, cycling, scooter and public transport stay free.
 *
 * Off unless creditsApi is set in js/config.js (your server's /api address, see store/CREDITS-GUIDE.md).
 * Open the app with ?credits=test to try the whole flow with pretend money.
 *
 * There are no accounts. Credits belong to a random code kept on this phone; typing the code on
 * another phone moves them there. The server keeps the balance.
 */
window.makeCredits = (config, { native = false } = {}) => {
  const params = new URLSearchParams(location.search);
  const test = params.get('credits') === 'test';
  const api = (config.creditsApi || '').replace(/\/$/, '');
  // Apple and Google require their own payment systems for this kind of purchase, so the store apps stay free for now.
  const on = !native && !config.demo && (test || !!api);
  const ADS = window.FARECHECK_ADS;
  const QUIET = { from: 10, to: 13, minutes: 30 }; // free half hour, phone's own time; same as server/credits.js
  const FREE_FOR = 30 * 60e3; // looking at the same trip again within this time costs nothing

  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const WALLET = test ? 'farecheck.credits.test.v1' : 'farecheck.credits.v1';
  const TRIPS = test ? 'farecheck.unlocked.test.v1' : 'farecheck.unlocked.v1';
  const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

  const c = { on, test, balance: null, packs: [], quiet: QUIET, freeAt: 0, freeUntil: 0, adsToGo: ADS.PER_CREDIT, change: () => { }, get code() { return test ? 'TEST' : read(WALLET, {}).token || ''; } };
  const set = (b, f) => { c.balance = b; if (f) { c.freeAt = f.freeAt || 0; c.freeUntil = f.freeUntil || 0; c.adsToGo = f.adsToGo || ADS.PER_CREDIT; } c.change(); };

  async function call(path, body, token = c.code) {
    const res = await fetch(api + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000)
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: res.status, balance: j.balance });
    return j;
  }

  c.load = async () => {
    if (!on) return;
    if (test) { c.packs = [{ id: 'p1', credits: 100, cents: 100 }, { id: 'p5', credits: 500, cents: 500 }, { id: 'p10', credits: 1000, cents: 1000 }]; const w = read(WALLET, { balance: 10 }); return set(w.balance, w); }
    const j = await call('/credits');
    c.packs = j.packs; set(j.balance, j);
  };

  // A wallet is made only when it's needed, not for every visitor.
  async function ensureWallet() {
    if (test || c.code) return;
    const j = await call('/credits/wallet', {});
    if (!write(WALLET, { token: j.token })) throw new Error('Your browser is blocking storage, so credits can\u2019t be kept. Turn off private browsing and try again.');
    set(j.balance);
  }

  const trips = () => Object.fromEntries(Object.entries(read(TRIPS, {})).filter(([, t]) => Date.now() - t.at < FREE_FOR));
  c.unlocked = key => {
    if (!on || trips()[key]?.paid) return true;
    if (Date.now() >= c.freeUntil) return false;
    write(TRIPS, { ...trips(), [key]: { id: newId(), at: Date.now(), paid: true } }); // seen during the free half hour: stays open
    return true;
  };

  // The free half hour: in quiet hours, once a day.
  c.canClaim = () => { const h = new Date().getHours(); return h >= QUIET.from && h < QUIET.to && Date.now() - c.freeAt > 20 * 3600e3; };
  c.claimFree = async () => {
    if (test) { const w = { balance: c.balance, freeAt: Date.now(), freeUntil: Date.now() + QUIET.minutes * 60e3 }; write(WALLET, w); return set(w.balance, w); }
    await ensureWallet();
    const j = await call('/credits/free', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    set(j.balance, j);
  };

  // Spend 1 credit on this trip. The id is saved first, so a retry after a lost connection is never charged twice.
  c.spend = async key => {
    const all = trips();
    if (all[key]?.paid) return;
    const t = all[key] = all[key] || { id: newId(), at: Date.now() };
    write(TRIPS, all);
    if (test) {
      if (c.balance < 1) throw Object.assign(new Error('No credits left'), { status: 402 });
      write(WALLET, { ...read(WALLET, {}), balance: c.balance - 1 }); set(c.balance - 1);
    } else {
      await ensureWallet();
      try { set((await call('/credits/spend', { id: t.id })).balance); }
      catch (e) { if (e.status === 402) set(e.balance ?? 0); throw e; }
    }
    write(TRIPS, { ...trips(), [key]: { ...t, at: Date.now(), paid: true } });
  };

  // Watch ads for credits. Only ads the rider starts, and closing one early is always possible.
  c.adsFor = cc => !on ? [] : ADS.running(cc, test ? ADS.EXAMPLES : ADS.ADS);
  let turn = 0;
  c.startAd = async cc => {
    if (test) { const l = c.adsFor(cc); return { view: 'test', ad: l[turn++ % l.length] }; }
    await ensureWallet();
    const j = await call('/credits/ad', { cc });
    return { view: j.view, ad: ADS.ADS.find(a => a.id === j.ad) };
  };
  c.endAd = async view => {
    if (!test) { const j = await call('/credits/ad/done', { view }); return set(j.balance, j); }
    const w = { ...read(WALLET, { balance: c.balance }), adsToGo: c.adsToGo - 1 || ADS.PER_CREDIT };
    if (c.adsToGo === 1) w.balance += 1;
    write(WALLET, w); set(w.balance, w);
  };

  c.topUp = async packId => {
    if (test) { const p = c.packs.find(x => x.id === packId); write(WALLET, { ...read(WALLET, {}), balance: c.balance + p.credits }); set(c.balance + p.credits); return true; }
    await ensureWallet();
    write(WALLET + '.before', c.balance);
    location.href = (await call('/credits/checkout', { pack: packId })).url; // Stripe's own payment page
    return false;
  };

  c.useCode = async code => {
    code = code.trim();
    const j = await call('/credits', null, code); // throws if the code isn't real, so the current one is never lost
    if (!write(WALLET, { token: code })) throw new Error('Your browser is blocking storage.');
    set(j.balance, j);
  };

  // Back from the payment page: the payment confirmation can take a few seconds to reach the server.
  c.returning = async () => {
    const result = params.get('topup');
    if (!on || test || !result) return null;
    params.delete('topup');
    history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
    if (result !== 'done') return 'cancelled';
    const before = read(WALLET + '.before', 0);
    for (let i = 0; i < 10; i++) {
      try { await c.load(); if (c.balance > before) return 'added'; } catch { /* try again */ }
      await new Promise(r => setTimeout(r, 1500));
    }
    return 'waiting';
  };
  return c;
};
