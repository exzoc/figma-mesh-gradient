// Loads the built plugin UI in a browser and exercises it: randomize, surprise,
// background switch, palette rows, composition tiles, sliders,
// locks, disclosures and history. Catches the runtime errors a type-check
// cannot, and reports whether the panel fits without scrolling.
//
//   node scripts/check-ui.mjs
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'url';
import { mkdirSync } from 'fs';
import { resolve, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const out = resolve(root, 'review');
mkdirSync(out, { recursive: true });

// Matches UI_WIDTH / UI_HEIGHT in src/code.ts.
const VIEWPORT = { width: 900, height: 720 };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});

await page.goto(pathToFileURL(resolve(root, 'dist/ui.html')).href);
await page.waitForTimeout(600);

for (let i = 0; i < 4; i++) {
  await page.click('#btn-randomize');
  await page.waitForTimeout(100);
}
for (let i = 0; i < 4; i++) {
  await page.click('#btn-surprise');
  await page.waitForTimeout(120);
}

const tiles = await page.$$('#style-grid .style-tile');
console.log('composition tiles:', tiles.length);
for (const t of tiles) {
  await t.click();
  await page.waitForTimeout(110);
}

for (const bg of ['black', 'white', 'black']) {
  await page.click('.bg-opt[data-bg=' + bg + ']');
  await page.waitForTimeout(120);
}

const swatches = await page.$$('#palette-picker .swatch');
console.log('palette swatches:', swatches.length, 'rows:', (await page.$$('#palette-picker .swatch-row')).length);
for (const p of swatches.slice(0, 30)) {
  await p.click();
  await page.waitForTimeout(40);
}
await page.click('#btn-generate');
await page.waitForTimeout(150);

await page.click('#fold-advanced summary');
await page.waitForTimeout(200);
const sliders = await page.$$('#sliders .slider:not([hidden]) .rng, #sliders-advanced .slider:not([hidden]) .rng');
console.log('sliders:', sliders.length);
for (const s of sliders) {
  const r = await s.boundingBox();
  // Drag and leave the track vertically: the value must keep following.
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.8, r.y - 80, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(50);
}

for (const lock of await page.$$('#locks .lock')) {
  await lock.click();
  await page.waitForTimeout(60);
}
await page.click('#btn-prev');
await page.click('#btn-next');
await page.click('#btn-fav');
await page.click('#btn-seed');
await page.waitForTimeout(400);

// Set directly rather than toggling: adding a favorite above already opens
// fold-favorites on its own, so a blind click here would close it instead.
await page.evaluate(() => {
  document.querySelector('#fold-favorites').classList.add('is-open');
  document.querySelector('#fold-size').classList.add('is-open');
});
await page.waitForTimeout(400); // outlast the .24s fold-open transition

const report = await page.evaluate(() => {
  const body = document.querySelector('.panel-body');
  return {
    style: document.getElementById('badge-style')?.textContent,
    palette: document.getElementById('badge-palette')?.textContent,
    background: document.getElementById('bg-switch')?.dataset.bg,
    favorites: document.getElementById('fav-count')?.textContent,
    // Everything collapsed is the state the panel opens in; expanded may scroll.
    panelScroll: body.scrollHeight - body.clientHeight,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  };
});

await page.screenshot({ path: resolve(out, 'ui-expanded.png') });

// Collapse the disclosures again and measure the default, first-open state.
await page.evaluate(() => {
  document.querySelector('#fold-favorites').classList.remove('is-open');
  document.querySelector('#fold-size').classList.remove('is-open');
  document.querySelector('#fold-advanced').classList.remove('is-open');
});
await page.waitForTimeout(400); // outlast the .24s fold collapse transitions
const collapsedScroll = await page.evaluate(() => {
  const b = document.querySelector('.panel-body');
  return b.scrollHeight - b.clientHeight;
});
await page.screenshot({ path: resolve(out, 'ui.png') });
await browser.close();

console.log('state:', JSON.stringify(report));
console.log('collapsed panel overflow (px):', collapsedScroll);
if (errors.length) {
  console.log('ERRORS:');
  for (const e of errors.slice(0, 12)) console.log('  ' + e);
  process.exit(1);
}
if (report.horizontalOverflow) {
  console.log('ERROR: horizontal overflow');
  process.exit(1);
}
console.log('UI exercised with no runtime errors -> review/ui.png, review/ui-expanded.png');
