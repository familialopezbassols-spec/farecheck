/*
 * Credits: balances, spending and Stripe top-ups. Setup steps are in store/CREDITS-GUIDE.md.
 *
 *   GET  /api/credits            -> { balance, packs }            (no wallet yet: the free starting credits)
 *   POST /api/credits/wallet     -> { token, balance }            new wallet; the token is the only key to it
 *   POST /api/credits/spend      { id } -> { balance }            1 credit; the same id is never charged twice
 *   POST /api/credits/free       { tz } -> { balance, freeUntil }  30 free minutes in quiet hours, once a day
 *   POST /api/credits/ad         -> { view, ad }                  start watching an ad
 *   POST /api/credits/ad/done    { view } -> { balance, adsToGo } every 2nd ad watched to the end gives 1 credit
 *   POST /api/credits/checkout   { pack } -> { url }              Stripe's payment page
 *   POST /api/stripe/webhook                                      Stripe confirms payments and refunds here
 *
 * Card details never reach this server. Credits are added only by a signed message from Stripe,
 * never because a browser says it paid. Every change is one line in data/credits.jsonl, written before
 * it takes effect. Tokens are stored hashed. Runs as ONE process; keep the data folder on a permanent disk.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ADS = require('../js/ads');

const PACKS = [
  { id: 'p1', credits: 100, cents: 100 },
  { id: 'p5', credits: 500, cents: 500 },
  { id: 'p10', credits: 1000, cents: 1000 }
];
const QUIET = { from: 10, to: 13, minutes: 30 }; // hours in the rider's own time zone; same as js/credits.js
const DAY = 864e5;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const fail = (status, error, extra) => Object.assign(new Error(error), { status, extra });

module.exports = function credits({ dataDir, env = process.env }) {
  const FILE = path.join(dataDir, 'credits.jsonl');
  const FREE = Number(env.FREE_CREDITS ?? 10);
  const { STRIPE_SECRET_KEY: KEY, STRIPE_WEBHOOK_SECRET: HOOK, APP_URL } = env;
  const STRIPE = env.STRIPE_API_BASE || 'https://api.stripe.com';
  const ready = !!(KEY && HOOK && APP_URL);

  const wallets = new Map();  // hashed token -> { balance, spent: Map(id -> time) }
  const payments = new Map(); // payment intent -> { w, credits, removed }
  const sessions = new Set(); // Stripe checkout sessions already credited

  function apply(r) {
    if (r.t === 'new') wallets.set(r.w, { balance: r.n, spent: new Map() });
    const w = wallets.get(r.w);
    if (!w) return;
    if (r.t === 'spend') { w.balance -= 1; w.spent.set(r.id, r.at); }
    if (r.t === 'free') w.freeAt = r.at;
    if (r.t === 'ad') { w.ads = (w.ads || 0) + 1; (w.adTimes = w.adTimes || []).push(r.at); if (w.ads % ADS.PER_CREDIT === 0) w.balance += 1; }
    if (r.t === 'topup') { w.balance += r.n; sessions.add(r.s); payments.set(r.pi, { w: r.w, credits: r.n, removed: 0 }); }
    if (r.t === 'refund') { w.balance -= r.taken; payments.get(r.pi).removed += r.n; }
  }
  function record(r) {
    r = { ...r, at: Date.now() };
    fs.mkdirSync(dataDir, { recursive: true });
    fs.appendFileSync(FILE, JSON.stringify(r) + '\n'); // if this fails, nothing changes
    apply(r);
  }
  if (fs.existsSync(FILE)) {
    const text = fs.readFileSync(FILE, 'utf8');
    text.split('\n').filter(Boolean).forEach((l, i) => { try { apply(JSON.parse(l)); } catch { console.error(`credits.jsonl line ${i + 1} could not be read and was skipped`); } });
    if (text && !text.endsWith('\n')) fs.appendFileSync(FILE, '\n'); // a half-written last line must not spoil the next one
  }

  // Free credits: at most 3 wallets a day from one address get them (addresses are kept in memory only).
  const given = new Map();
  function freeFor(ip) {
    const now = Date.now(), g = (given.get(ip) || []).filter(t => now - t < DAY);
    if (g.length >= 3) return 0;
    given.set(ip, [...g, now]);
    return FREE;
  }
  setInterval(() => {
    const old = Date.now() - DAY;
    for (const [k, v] of watching) if (v.at < old) watching.delete(k);
    for (const [ip, ts] of given) if (ts.every(t => t < old)) given.delete(ip);
    for (const w of wallets.values()) for (const [id, at] of w.spent) if (at < old) w.spent.delete(id);
  }, 3600e3).unref();

  const tokenOf = req => (/^Bearer ([\w-]{20,64})$/.exec(req.headers.authorization || '') || [])[1];
  function wallet(req) {
    const t = tokenOf(req), w = t && wallets.get(sha(t));
    if (!w) throw fail(401, 'That code was not found. Check it and try again.');
    return { key: sha(t), w };
  }

  // Watching ads. The server times each one, so a page can't claim an ad it didn't show for long enough.
  const watching = new Map(); // wallet -> { view, ad, at }: one ad at a time
  const toGo = w => ADS.PER_CREDIT - (w.ads || 0) % ADS.PER_CREDIT;
  function startAd(key, w, cc) {
    w.adTimes = (w.adTimes || []).filter(t => Date.now() - t < DAY);
    if (w.adTimes.length >= ADS.PER_DAY) throw fail(403, 'You have watched all of today\u2019s ads. Come back tomorrow.');
    const list = ADS.running(cc);
    if (!list.length) throw fail(404, 'There are no ads right now.');
    const last = watching.get(key)?.ad, pool = list.length > 1 ? list.filter(a => a.id !== last) : list;
    const v = { view: crypto.randomBytes(9).toString('hex'), ad: pool[crypto.randomInt(pool.length)].id, at: Date.now() };
    watching.set(key, v);
    return { view: v.view, ad: v.ad };
  }
  function endAd(key, w, id) {
    const v = watching.get(key);
    if (!v || v.done || v.view !== id) throw fail(400, 'That ad has ended. Start another one.');
    if (Date.now() - v.at < ADS.SECONDS * 1000 - 500) throw fail(400, 'Watch the ad to the end to earn credits.');
    record({ t: 'ad', w: key, a: v.ad });
    v.done = true;
    return view(w);
  }

  const view = w => ({ balance: w.balance, adsToGo: toGo(w), freeAt: w.freeAt || 0, freeUntil: w.freeAt ? w.freeAt + QUIET.minutes * 60e3 : 0 });
  function claimFree(key, w, tz) {
    let hour;
    try { hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date())); } catch { throw fail(400, 'Not valid'); }
    if (hour < QUIET.from || hour >= QUIET.to) throw fail(403, `Free searches are from ${QUIET.from}:00 to ${QUIET.to}:00.`);
    if (Date.now() - (w.freeAt || 0) < 20 * 3600e3) throw fail(403, 'You already had your free half hour today. Come back tomorrow.');
    record({ t: 'free', w: key });
    return view(w);
  }

  async function checkout(key, pack) {
    if (!ready) throw fail(503, 'Top-ups are not switched on yet.');
    const site = APP_URL + (APP_URL.includes('?') ? '&' : '?');
    const body = new URLSearchParams({
      mode: 'payment', success_url: site + 'topup=done', cancel_url: site + 'topup=cancelled',
      'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': pack.cents,
      'line_items[0][price_data][product_data][name]': `${pack.credits} Farecheck credits`,
      'metadata[wallet]': key, 'metadata[credits]': pack.credits
    });
    let res, j;
    try {
      res = await fetch(STRIPE + '/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY }, body, signal: AbortSignal.timeout(10000) });
      j = await res.json();
    } catch { throw fail(502, 'The payment page could not be opened. You have not been charged. Try again.'); }
    if (!res.ok || !j.url) { console.error('Stripe:', j.error?.message); throw fail(502, 'The payment page could not be opened. You have not been charged. Try again.'); }
    return { url: j.url };
  }

  function signed(raw, header = '') {
    const parts = header.split(',').map(p => p.split('='));
    const t = (parts.find(p => p[0] === 't') || [])[1];
    if (!HOOK || !t || Math.abs(Date.now() / 1000 - t) > 300) return false;
    const want = Buffer.from(crypto.createHmac('sha256', HOOK).update(`${t}.${raw}`).digest('hex'));
    return parts.some(([k, v]) => k === 'v1' && v.length === want.length && crypto.timingSafeEqual(Buffer.from(v), want));
  }

  function webhook(raw, header) {
    if (!signed(raw, header)) throw fail(400, 'Bad signature');
    const { type, data } = JSON.parse(raw), o = data.object;
    if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
      const n = Number(o.metadata?.credits), w = o.metadata?.wallet;
      if (o.payment_status === 'paid' && n > 0 && wallets.has(w) && !sessions.has(o.id)) record({ t: 'topup', w, n, s: o.id, pi: o.payment_intent });
    }
    if (type === 'charge.refunded' && payments.has(o.payment_intent)) {
      const p = payments.get(o.payment_intent);
      const n = Math.round(p.credits * o.amount_refunded / o.amount) - p.removed; // Stripe sends the running total
      if (n > 0) record({ t: 'refund', w: p.w, pi: o.payment_intent, n, taken: Math.min(n, wallets.get(p.w).balance) });
    }
    return { received: true };
  }

  // Returns the answer, or undefined if the address isn't ours. Throws { status } on a refusal.
  return async function handle(req, { ip, raw }) {
    const at = `${req.method} ${req.url.split('?')[0]}`;
    if (at === 'POST /api/stripe/webhook') return webhook(await raw(), req.headers['stripe-signature']);
    if (at === 'GET /api/credits') return { ...(req.headers.authorization ? view(wallet(req).w) : { balance: FREE }), packs: PACKS };
    if (at === 'POST /api/credits/wallet') {
      const token = crypto.randomBytes(15).toString('base64url'), n = freeFor(ip);
      record({ t: 'new', w: sha(token), n });
      return { token, balance: n };
    }
    if (!['POST /api/credits/spend', 'POST /api/credits/checkout', 'POST /api/credits/free', 'POST /api/credits/ad', 'POST /api/credits/ad/done'].includes(at)) return undefined;
    const { key, w } = wallet(req);
    let body; try { body = JSON.parse(await raw()); } catch { throw fail(400, 'Not valid'); }
    if (!body || typeof body !== 'object') throw fail(400, 'Not valid');
    if (at.endsWith('/ad')) return startAd(key, w, typeof body.cc === 'string' ? body.cc : '');
    if (at.endsWith('/ad/done')) return endAd(key, w, body.view);
    if (at.endsWith('free')) return claimFree(key, w, body.tz);
    if (at.endsWith('checkout')) {
      const pack = PACKS.find(p => p.id === body.pack);
      if (!pack) throw fail(400, 'Unknown pack');
      return checkout(key, pack);
    }
    if (!/^[a-f0-9]{24}$/.test(body.id)) throw fail(400, 'Not valid');
    if (!w.spent.has(body.id)) {
      if (w.balance < 1) throw fail(402, 'No credits left', { balance: w.balance });
      record({ t: 'spend', w: key, id: body.id });
    }
    return { balance: w.balance };
  };
};
