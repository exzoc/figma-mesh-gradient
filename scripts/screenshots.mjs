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
const LOOK = {
  blur: 0.7, intensity: 1, size: 1, cluster: 0.44,
  turbulence: 0.28, turbulenceScale: 0.36, noise: 0,
};
const BLACK = { background: 'black' };

const shots = [
  {
    name: 'cover', w: 1920, h: 960,
    cfg: { palette: 'r-magenta-sun', wordmark: true,
      state: { ...LOOK, seed: 0x51e3c4, shapeStyle: 'spectrum' } },
  },
  {
    name: 'screenshot-1-stack-black', w: 1600, h: 1000,
    cfg: { palette: 'r-brand', state: { ...LOOK, ...BLACK, seed: 0x51e3c4, shapeStyle: 'stack' } },
  },
  {
    name: 'screenshot-2-duo', w: 1600, h: 1000,
    cfg: { palette: 'mc-violet', state: { ...LOOK, seed: 0x2b77a1, shapeStyle: 'duo' } },
  },
  {
    name: 'screenshot-3-scatter-black', w: 1600, h: 1000,
    cfg: { palette: 'mw-gold', state: { ...LOOK, ...BLACK, seed: 0x51e3c4, shapeStyle: 'scatter' } },
  },
  {
    name: 'screenshot-4-orbit', w: 1600, h: 1000,
    cfg: { palette: 'r-ocean-pink', state: { ...LOOK, seed: 0x7ac3f1, shapeStyle: 'orbit' } },
  },
  {
    // Instagram post, the new default size.
    name: 'screenshot-5-post-4x5', w: 1080, h: 1350,
    cfg: { palette: 'magenta-neon', state: { ...LOOK, ...BLACK, seed: 0x7ac3f1, shapeStyle: 'stack' } },
  },
  {
    // Square icon: one mass, tighter blur so it survives being shown at 32px.
    name: 'icon', w: 512, h: 512,
    cfg: { palette: 'magenta-neon', state: {
      ...LOOK, seed: 0x7ac3f1, shapeStyle: 'single', blur: 0.5, cluster: 0.6 } },
  },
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
