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

const shots = [
  {
    name: 'cover', w: 1920, h: 960,
    cfg: { palette: 'spectrum', wordmark: true, state: {
      seed: 0x7ac3f1, shapeStyle: 'stack', turbulence: 0.3, turbulenceScale: 0.42,
      cluster: 0.5, size: 0.7, blur: 0.56, intensity: 0.95, noise: 0.3 } },
  },
  {
    name: 'screenshot-1-single', w: 1600, h: 1000,
    cfg: { palette: 'punch', state: {
      seed: 0x11a2, shapeStyle: 'single', turbulence: 0.5, turbulenceScale: 0.38,
      cluster: 0.6, size: 0.82, blur: 0.5, intensity: 0.95, noise: 0.32 } },
  },
  {
    name: 'screenshot-2-spectrum', w: 1600, h: 1000,
    cfg: { palette: 'signature', state: {
      seed: 0x2b77, shapeStyle: 'spectrum', turbulence: 0.16, turbulenceScale: 0.4,
      cluster: 0.5, size: 0.66, blur: 0.5, intensity: 0.95, noise: 0.3 } },
  },
  {
    name: 'screenshot-3-duo', w: 1600, h: 1000,
    cfg: { palette: 'electric', state: {
      seed: 0x3c19, shapeStyle: 'duo', turbulence: 0.36, turbulenceScale: 0.5,
      cluster: 0.5, size: 0.62, blur: 0.52, intensity: 0.95, noise: 0.32 } },
  },
  {
    name: 'screenshot-4-orbit', w: 1600, h: 1000,
    cfg: { palette: 'neon', state: {
      seed: 0x8c21, shapeStyle: 'orbit', turbulence: 0.32, turbulenceScale: 0.45,
      cluster: 0.33, size: 0.58, blur: 0.5, intensity: 0.95, noise: 0.3 } },
  },
  {
    name: 'screenshot-5-stack', w: 1600, h: 1000,
    cfg: { palette: 'sunset', state: {
      seed: 0x5f0a, shapeStyle: 'stack', turbulence: 0.24, turbulenceScale: 0.4,
      cluster: 0.55, size: 0.66, blur: 0.5, intensity: 0.95, noise: 0.3 } },
  },
  {
    name: 'icon', w: 512, h: 512,
    cfg: { palette: 'neon', state: {
      seed: 0x2f5c, shapeStyle: 'single', turbulence: 0.34, turbulenceScale: 0.42,
      cluster: 0.5, size: 0.78, blur: 0.42, intensity: 1, noise: 0.12 } },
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

// Plugin UI shot.
await page.setViewportSize({ width: 900, height: 680 });
await page.goto(uiUrl);
await page.waitForTimeout(500);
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
