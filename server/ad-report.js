/*
 * What to show a business: ad views, ad clicks and ride button taps, per month.
 *   node server/ad-report.js        (reads FARECHECK_DATA_DIR, or server/data)
 */
const fs = require('fs'), path = require('path');
const dir = process.env.FARECHECK_DATA_DIR || path.join(__dirname, 'data');
const rows = f => { try { return fs.readFileSync(path.join(dir, f), 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { return []; } };
const out = {};
const add = (at, what, id) => { const k = [new Date(at).toISOString().slice(0, 7), what, id].join('  '); out[k] = (out[k] || 0) + 1; };
for (const r of rows('credits.jsonl')) if (r.t === 'ad') add(r.at, 'ad watched to the end', r.a);
for (const r of rows('clicks.jsonl')) add(r.at, r.kind === 'ad' ? 'ad clicked' : 'ride button tapped', r.id);
console.log(Object.entries(out).sort().map(([k, n]) => `${k}: ${n}`).join('\n') || 'Nothing counted yet.');
