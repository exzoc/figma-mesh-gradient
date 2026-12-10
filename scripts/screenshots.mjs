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
// a different composition (picked off a contact sheet, not guessed). Heavy
// blur plus a 1.7x zoom (ZOOM below) so colour runs edge to edge.
const look = (i, palette, shapeStyle, background) => ({
  palette,
  state: {
    seed: 0x2000 + i * 104729, shapeStyle, background, colorCount: 4,
    blur: 0.9 + (i % 3) * 0.05, intensity: 1, size: 1, cluster: 0.15 + (i % 4) * 0.1,
    turbulence: 0.35, turbulenceScale: 0.3, noise: 0, rotation: ((i * 29) % 100) / 100, saturation: 1,
  },
});
const ZOOM = 1.7;

const W = 1920, H = 1080;
const shots = [
  { name: 'screenshot-1', w: W, h: H, cfg: look(0, 'magenta-neon', 'stack', 'white') },
  { name: 'screenshot-2', w: W, h: H, cfg: look(26, 'sp-prism', 'scatter', 'black') },
  { name: 'screenshot-3', w: W, h: H, cfg: look(3, 'r-magenta-sun', 'duo', 'white') },
  { name: 'screenshot-4', w: W, h: H, cfg: look(14, 'mc-ice', 'scatter', 'black') },
  { name: 'screenshot-5', w: W, h: H, cfg: look(7, 'r-aurora', 'orbit', 'white') },
  { name: 'screenshot-6', w: W, h: H, cfg: look(17, 'r-spectrum', 'auto', 'black') },
  {
    // Square icon: one mass, tighter blur so it survives being shown at 32px.
    name: 'icon', w: 512, h: 512, zoom: 1,
    cfg: { palette: 'magenta-neon', state: { ...look(0, 'magenta-neon', 'single', 'white').state, blur: 0.5, cluster: 0.6, rotation: 0.5 } },
  },
];

// Cover: three Instagram posts (4:5) — what the plugin is for.
const posts = [
  look(2, 'mc-violet', 'scatter', 'black'),
  look(0, 'magenta-neon', 'stack', 'white'),
  look(26, 'sp-prism', 'scatter', 'black'),
];

/** Renders one frame and zooms it so the soft edges fall outside. */
async function shoot(page, cfg, zoom = ZOOM) {
  await page.goto(shotUrl);
  await page.evaluate(([c, z]) => {
    window.renderShot(c);
    document.body.style.overflow = 'hidden';
    document.getElementById('c').style.transform = `scale(${z})`;
  }, [cfg, zoom]);
  await page.waitForTimeout(200);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();

for (const s of shots) {
  await page.setViewportSize({ width: s.w, height: s.h });
  await shoot(page, s.cfg, s.zoom);
  await page.screenshot({ path: resolve(out, `${s.name}.png`) });
  console.log('saved', s.name);
}

// Cover posts, then the cover laid out from them.
const postFiles = [];
for (const [i, cfg] of posts.entries()) {
  await page.setViewportSize({ width: 1080, height: 1350 });
  await shoot(page, cfg);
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
