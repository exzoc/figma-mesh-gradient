// Renders contact sheets of candidate promo frames into review/, so the shots
// used in screenshots.mjs can be picked by looking at a grid.
//
//   node scripts/promo-candidates.mjs           # default sweep
//   node scripts/promo-candidates.mjs 2         # sheet index (see SHEETS)
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'url';
import { mkdirSync } from 'fs';
import { resolve, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const out = resolve(root, 'review');
mkdirSync(out, { recursive: true });

// Parameters that fill the frame instead of leaving a white margin: large shapes,
// mid cluster, generous blur. Turbulence stays low so the colour reads as one mass.
const BASE = {
  blur: 0.56, intensity: 0.98, size: 0.9, cluster: 0.6,
  turbulence: 0.26, turbulenceScale: 0.36, noise: 0.3,
};

const SEEDS = [0x7ac3f1, 0x2b77a1, 0x51e3c4, 0x9d24b8];

/** Palette + style pairs worth trying; every palette here blends without mud. */
const COMBOS = [
  ['magenta-electric', 'spectrum'],
  ['magenta-electric', 'stack'],
  ['punch', 'single'],
  ['punch', 'spectrum'],
  ['magenta-neon', 'stack'],
  ['magenta-neon', 'duo'],
  ['aurora', 'spectrum'],
  ['aurora', 'stack'],
  ['electric', 'duo'],
  ['electric', 'stack'],
  ['ocean', 'spectrum'],
  ['candy', 'single'],
  ['mono-magenta', 'stack'],
  ['mono-blue', 'spectrum'],
  ['sunset', 'single'],
  ['neon', 'orbit'],
];

const SHEETS = [
  // 0: every combo at one seed — pick the palette/style pairs that read best.
  () => COMBOS.map(([palette, style]) => ({
    label: `${palette} · ${style}`,
    cfg: { palette, state: { ...BASE, seed: SEEDS[0], shapeStyle: style } },
  })),
  // 1: the strongest pairs across four seeds — pick the seed.
  () => COMBOS.slice(0, 4).flatMap(([palette, style]) =>
    SEEDS.map((seed) => ({
      label: `${palette} · ${style} · ${seed.toString(16)}`,
      cfg: { palette, state: { ...BASE, seed, shapeStyle: style } },
    }))),
  // 2: blur sweep per style — reference 2 gets its richness from heavy blur
  // melting several single-colour masses together, so find where that happens.
  () => ['stack', 'scatter', 'orbit', 'duo'].flatMap((style) =>
    [0.5, 0.62, 0.74, 0.86].map((blur) => ({
      label: `${style} · blur ${blur}`,
      cfg: {
        palette: 'signature',
        state: { ...BASE, blur, size: 1, cluster: 0.45, seed: SEEDS[0], shapeStyle: style },
      },
    }))),
  // 3: the reference-2 recipe across palettes and seeds: big masses, spread out,
  // melted by blur.
  () => ['signature', 'magenta-neon', 'aurora', 'electric'].flatMap((palette) =>
    SEEDS.map((seed) => ({
      label: `${palette} · ${seed.toString(16)}`,
      cfg: {
        palette,
        state: {
          ...BASE, blur: 0.72, size: 1, cluster: 0.4, intensity: 1,
          turbulence: 0.3, seed, shapeStyle: 'scatter',
        },
      },
    }))),
  // 4: the shortlist — one frame per composition style in the good zone found
  // above, each on a palette that suits it. This is what screenshots.mjs ships.
  () => [
    ['spectrum', 'signature', 0x51e3c4],
    ['spectrum', 'magenta-electric', 0x2b77a1],
    ['single', 'punch', 0x7ac3f1],
    ['single', 'candy', 0x51e3c4],
    ['stack', 'magenta-neon', 0x7ac3f1],
    ['stack', 'aurora', 0x51e3c4],
    ['duo', 'electric', 0x2b77a1],
    ['duo', 'ocean', 0x7ac3f1],
    ['orbit', 'magenta-neon', 0x51e3c4],
    ['orbit', 'sunset', 0x9d24b8],
    ['scatter', 'electric', 0x51e3c4],
    ['scatter', 'aurora', 0x7ac3f1],
    ['scatter', 'magenta-neon', 0x7ac3f1],
    ['scatter', 'signature', 0x51e3c4],
    ['spectrum', 'mono-magenta', 0x7ac3f1],
    ['stack', 'punch', 0x2b77a1],
  ].map(([style, palette, seed]) => ({
    label: `${style} · ${palette}`,
    cfg: {
      palette,
      state: {
        ...BASE, blur: 0.7, size: 1, cluster: 0.44, intensity: 1,
        turbulence: 0.28, seed, shapeStyle: style,
      },
    },
  })),
  // 5: what a user actually sees — the Balanced defaults on style "auto" across
  // unrelated seeds and palettes. This is the sheet that says whether the
  // out-of-the-box result is good, not whether a hand-picked frame is.
  () => {
    const BALANCED = {
      blur: 0.7, intensity: 1, size: 0.94, cluster: 0.45,
      turbulence: 0.22, turbulenceScale: 0.36, noise: 0.28,
    };
    const palettes = [
      'signature', 'punch', 'magenta-neon', 'magenta-dusk', 'sunset', 'fire',
      'aurora', 'ocean', 'ice', 'electric', 'neon', 'candy',
      'pastel', 'luxury', 'ink', 'blush',
    ];
    return palettes.map((palette, i) => ({
      label: palette,
      cfg: { palette, state: { ...BALANCED, seed: (0x9e3779b1 * (i + 7)) >>> 0, shapeStyle: 'auto' } },
    }));
  },
  // 6: size / cluster sweep on one pair — pick how full the frame should be.
  () => [0.7, 0.8, 0.9, 1].flatMap((size) =>
    [0.45, 0.6, 0.75, 0.9].map((cluster) => ({
      label: `size ${size} · cluster ${cluster}`,
      cfg: {
        palette: 'magenta-electric',
        state: { ...BASE, size, cluster, seed: SEEDS[0], shapeStyle: 'spectrum' },
      },
    }))),
];

const which = Number(process.argv[2] || 0);
const items = SHEETS[which]();
const COLS = 4;
const CELL_W = 320;
const CELL_H = 200;
const rows = Math.ceil(items.length / COLS);

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: COLS * CELL_W + (COLS - 1) * 10 + 20, height: rows * CELL_H + (rows - 1) * 10 + 20 },
  deviceScaleFactor: 2,
});
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(pathToFileURL(resolve(root, 'dist/shot.html')).href);
await page.evaluate(
  ([list, cols, w, h]) => window.renderSheet(list, cols, w, h),
  [items, COLS, CELL_W, CELL_H],
);
await page.waitForTimeout(400);
const file = resolve(out, `candidates-${which}.png`);
await page.screenshot({ path: file });
await browser.close();
console.log(`${items.length} candidates -> ${file}`);
