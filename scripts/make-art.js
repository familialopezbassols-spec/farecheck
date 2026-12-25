/*
 * Draws the app icon, splash screens and Google Play feature graphic.
 * Output: assets/ (source images for `npx @capacitor/assets generate`) and store/graphics/.
 * Run: node scripts/make-art.js   (needs Playwright: npm i -D playwright && npx playwright install chromium)
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const TEAL = '#0b5d63', INK = '#14161a';

// The mark: a dotted route from a round pickup pin to a square destination pin.
const mark = (bg) => `
  ${bg ? `<rect width="512" height="512" fill="${TEAL}"/>` : ''}
  <path d="M150 330 C 200 200, 300 300, 360 170" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round" stroke-dasharray="1 48"/>
  <circle cx="150" cy="335" r="46" fill="#fff"/><circle cx="150" cy="335" r="20" fill="${TEAL}"/>
  <rect x="318" y="122" width="88" height="88" rx="18" fill="${INK}" stroke="#fff" stroke-width="14"/>`;

const jobs = [
  // Capacitor assets sources
  { out: 'assets/icon-only.png', w: 1024, h: 1024, html: `<svg width="1024" height="1024" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'assets/icon-background.png', w: 1024, h: 1024, html: `<div style="width:1024px;height:1024px;background:${TEAL}"></div>` },
  // Adaptive icon foreground: mark inside the central 66% safe zone, transparent around it
  { out: 'assets/icon-foreground.png', w: 1024, h: 1024, transparent: true,
    html: `<svg width="1024" height="1024" viewBox="-128 -128 768 768">${mark(false)}</svg>` },
  { out: 'assets/splash.png', w: 2732, h: 2732, html: splash('#ffffff', INK) },
  { out: 'assets/splash-dark.png', w: 2732, h: 2732, html: splash('#0d1416', '#e7eef0') },
  // Web icons
  { out: 'icons/icon-192.png', w: 192, h: 192, html: `<svg width="192" height="192" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'icons/icon-512.png', w: 512, h: 512, html: `<svg width="512" height="512" viewBox="0 0 512 512">${mark(true)}</svg>` },
  // Store graphics
  { out: 'store/graphics/app-icon-1024.png', w: 1024, h: 1024, html: `<svg width="1024" height="1024" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'store/graphics/play-icon-512.png', w: 512, h: 512, html: `<svg width="512" height="512" viewBox="0 0 512 512">${mark(true)}</svg>` },
  { out: 'store/graphics/play-feature-graphic-1024x500.png', w: 1024, h: 500, html: `
    <div style="width:1024px;height:500px;background:${TEAL};display:flex;align-items:center;gap:56px;padding:0 72px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;color:#fff">
      <svg width="250" height="250" viewBox="0 0 512 512" style="flex:none;border-radius:56px;box-shadow:0 12px 40px rgb(0 0 0/.25)">${mark(true)}</svg>
      <div><div style="font-size:84px;font-weight:700;letter-spacing:-2px;line-height:1">Farecheck</div>
      <div style="font-size:36px;line-height:1.25;margin-top:20px;opacity:.95">Taxi, ride, metro, bike or walk.<br>See every price for your trip.</div></div>
    </div>` }
];

function splash(bg, fg) {
  return `<div style="width:2732px;height:2732px;background:${bg};display:grid;place-items:center">
    <div style="display:grid;justify-items:center;gap:60px;font-family:Inter,system-ui,sans-serif">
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
