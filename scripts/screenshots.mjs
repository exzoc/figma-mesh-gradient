// Headless screenshot generator for the plugin listing.
// Renders exact-size marketing assets into promo/ using Playwright + the real
// rendering engine (dist/shot.html, dist/ui.html, dist/gallery.html).
//
//   node scripts/screenshots.mjs
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'url';
import { mkdirSync } from 'fs';
import { resolve, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const out = resolve(root, 'promo');
mkdirSync(out, { recursive: true });

const shotUrl = pathToFileURL(resolve(root, 'dist/shot.html')).href;
const uiUrl = pathToFileURL(resolve(root, 'dist/ui.html')).href;
const galleryUrl = pathToFileURL(resolve(root, 'dist/gallery.html')).href;

// Every frame below was picked off a contact sheet — see scripts/promo-candidates.mjs.
// LOOK is the zone that reads best: large masses, generous blur, low turbulence,
// so colour fills the frame instead of floating in white.
// Frame i of the candidate sweep: seed and look vary with i, so each shot is
// a different composition (picked off a contact sheet, not guessed).
const look = (i, palette, shapeStyle, background) => ({
  palette,
  state: {
    seed: 0x1000 + i * 7919, shapeStyle, background,
    blur: 0.74 + (i % 3) * 0.05, intensity: 1, size: 0.95 + (i % 4) * 0.02,
    cluster: 0.3 + (i % 5) * 0.06, turbulence: 0.3, turbulenceScale: 0.36,
    noise: 0, rotation: ((i * 37) % 100) / 100, saturation: 1,
  },
});

const W = 1920, H = 1080;
const shots = [
  { name: 'screenshot-1', w: W, h: H, cfg: look(4, 'magenta-neon', 'orbit', 'white') },
  { name: 'screenshot-2', w: W, h: H, cfg: look(35, 'r-magenta-sun', 'scatter', 'black') },
  { name: 'screenshot-3', w: W, h: H, cfg: look(46, 'sp-prism', 'orbit', 'white') },
  { name: 'screenshot-4', w: W, h: H, cfg: look(33, 'r-ocean-pink', 'duo', 'black') },
  { name: 'screenshot-5', w: W, h: H, cfg: look(16, 'lg-acid', 'orbit', 'white') },
  { name: 'screenshot-6', w: W, h: H, cfg: look(15, 'aurora', 'duo', 'black') },
  {
    // Square icon: one mass, tighter blur so it survives being shown at 32px.
    name: 'icon', w: 512, h: 512,
    cfg: { palette: 'magenta-neon', state: { ...look(4, 'magenta-neon', 'single', 'white').state, blur: 0.5, cluster: 0.6, rotation: 0.5 } },
  },
];

// Cover: five Instagram posts (4:5) in a row — what the plugin is for.
const posts = [
  look(8, 'r-ultraviolet', 'stack', 'white'),
  look(11, 'r-magenta-sun', 'scatter', 'black'),
  look(28, 'magenta-neon', 'orbit', 'white'),
  look(21, 'mc-violet', 'duo', 'black'),
  look(14, 'mw-gold', 'stack', 'white'),
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();

for (const s of shots) {
  await page.setViewportSize({ width: s.w, height: s.h });
  await page.goto(shotUrl);
  await page.evaluate((cfg) => {
    // eslint-disable-next-line no-undef
    window.renderShot(cfg);
  }, s.cfg);
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(out, `${s.name}.png`) });
  console.log('saved', s.name);
}

// Cover posts, then the cover laid out from them.
const postFiles = [];
for (const [i, cfg] of posts.entries()) {
  await page.setViewportSize({ width: 1080, height: 1350 });
  await page.goto(shotUrl);
  await page.evaluate((c) => window.renderShot(c), cfg);
  await page.waitForTimeout(200);
  postFiles.push((await page.screenshot()).toString('base64'));
  console.log('rendered post', i);
}
await page.setViewportSize({ width: 1920, height: 1080 });
await page.setContent(`<body style="margin:0;height:1080px;overflow:hidden;background:#0b0b0f;display:flex;
  align-items:center;justify-content:center;gap:32px">${postFiles.map((b) =>
  `<img src="data:image/png;base64,${b}" style="width:656px;height:820px;flex:none;border-radius:28px">`).join('')}</body>`);
await page.waitForTimeout(200);
await page.screenshot({ path: resolve(out, 'cover.png') });
console.log('saved cover');

// Plugin UI shot — matches UI_WIDTH / UI_HEIGHT in src/code.ts.
await page.setViewportSize({ width: 900, height: 720 });
await page.goto(uiUrl);
await page.waitForTimeout(500);
await page.click('.bg-opt[data-bg=black]');
await page.click('.swatch[data-id=r-magenta-sun]');
await page.waitForTimeout(900); // outlast the background cross-fade
await page.screenshot({ path: resolve(out, 'plugin-ui.png') });
console.log('saved plugin-ui');

// Gallery (full page).
await page.setViewportSize({ width: 1240, height: 900 });
await page.goto(galleryUrl);
await page.waitForTimeout(500);
await page.screenshot({ path: resolve(out, 'gallery.png'), fullPage: true });
console.log('saved gallery');

await browser.close();
console.log('DONE -> promo/');
