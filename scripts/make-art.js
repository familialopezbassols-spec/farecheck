/*
 * Draws the app icon, splash screens and Google Play feature graphic.
 * Output: assets/ (source images for `npx @capacitor/assets generate`) and store/graphics/.
 * Run: node scripts/make-art.js   (needs Playwright: npm i -D playwright && npx playwright install chromium)
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const YELLOW = '#ffcc00', INK = '#15171a';

// The logo lives in js/doodles.js: a trip drawn as a tick, from a start ring to an arrival pin.
const logo = /window\.LOGO = '(.*?)';/.exec(fs.readFileSync(path.join(ROOT, 'js/doodles.js'), 'utf8'))[1];
const [tile] = /<rect[^>]*>/.exec(logo);
// Icons are full squares (phones round the corners themselves); without a background only the tick is drawn.
const mark = bg => `<g transform="scale(16)">${bg ? '<rect width="32" height="32" fill="#ffcc00"/>' : ''}${logo.replace(tile, '')}</g>`;

const jobs = [
  // Capacitor assets sources
  { out: 'assets/icon-only.png', w: 1024, h: 1024, html: `<svg width="1024" height="1024" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'assets/icon-background.png', w: 1024, h: 1024, html: `<div style="width:1024px;height:1024px;background:${YELLOW}"></div>` },
  // Adaptive icon foreground: mark inside the central 66% safe zone, transparent around it
  { out: 'assets/icon-foreground.png', w: 1024, h: 1024, transparent: true,
    html: `<svg width="1024" height="1024" viewBox="-128 -128 768 768">${mark(false)}</svg>` },
  { out: 'assets/splash.png', w: 2732, h: 2732, html: splash('#ffffff', INK) },
  { out: 'assets/splash-dark.png', w: 2732, h: 2732, html: splash('#17181a', '#f2f1ed') },
  // Web icons
  { out: 'icons/icon-192.png', w: 192, h: 192, html: `<svg width="192" height="192" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'icons/icon-512.png', w: 512, h: 512, html: `<svg width="512" height="512" viewBox="0 0 512 512">${mark(true)}</svg>` },
  // Store graphics
  { out: 'store/graphics/app-icon-1024.png', w: 1024, h: 1024, html: `<svg width="1024" height="1024" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'store/graphics/play-icon-512.png', w: 512, h: 512, html: `<svg width="512" height="512" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'store/graphics/play-feature-graphic-1024x500.png', w: 1024, h: 500, html: `
    <div style="width:1024px;height:500px;background:${YELLOW};display:flex;align-items:center;gap:56px;padding:0 72px;box-sizing:border-box;font-family:Barlow,Inter,system-ui,sans-serif;color:${INK}">
      <svg width="250" height="250" viewBox="40 40 432 432" style="flex:none">${mark(false)}</svg>
      <div><div style="font-size:84px;font-weight:700;letter-spacing:-2px;line-height:1">Farecheck</div>
      <div style="font-size:36px;line-height:1.25;margin-top:20px;opacity:.85">Taxi, ride, metro, bike or walk.<br>Compare every way across town.</div></div>
    </div>` }
];

function splash(bg, fg) {
  return `<div style="width:2732px;height:2732px;background:${bg};display:grid;place-items:center">
    <div style="display:grid;justify-items:center;gap:60px;font-family:Barlow,Inter,system-ui,sans-serif">
      <svg width="440" height="440" viewBox="0 0 512 512" style="border-radius:96px">${mark(true)}</svg>
      <div style="font-size:120px;font-weight:700;color:${fg};letter-spacing:-3px">Farecheck</div>
    </div></div>`;
}

(async () => {
  const b = await chromium.launch();
  for (const j of jobs) {
    const pg = await b.newPage({ viewport: { width: j.w, height: j.h } });
    await pg.setContent(`<html><body style="margin:0;${j.transparent ? 'background:transparent' : ''}">${j.html}</body></html>`);
    const file = path.join(ROOT, j.out);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await pg.screenshot({ path: file, omitBackground: !!j.transparent, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    await pg.close();
    console.log('wrote', j.out);
  }
  await b.close();
})();
