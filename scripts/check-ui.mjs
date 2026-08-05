// Loads the built plugin UI in a browser and exercises it: randomize, surprise,
// palette strip + drawer, composition tiles, look presets, both slider groups,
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

const quick = await page.$$('#palette-picker > .swatch-grid .swatch');
console.log('quick swatches:', quick.length);
for (const p of quick) {
  await p.click();
  await page.waitForTimeout(60);
}

// The full library lives behind a disclosure.
await page.click('#palette-picker .disclosure-btn');
await page.waitForTimeout(200);
const all = await page.$$('#palette-picker .palette-drawer .swatch');
console.log('drawer swatches:', all.length);
for (const p of all.slice(0, 12)) {
  await p.click();
  await page.waitForTimeout(60);
}
await page.click('#btn-generate');
await page.waitForTimeout(150);

const looks = await page.$$('#look-presets .chip');
console.log('look presets:', looks.length);
for (const l of looks) {
  await l.click();
  await page.waitForTimeout(120);
}

await page.click('#fold-advanced summary');
await page.waitForTimeout(200);
const sliders = await page.$$('#sliders input[type=range], #sliders-advanced input[type=range]');
console.log('sliders:', sliders.length);
for (const s of sliders) {
  await s.evaluate((el) => {
    el.value = '75';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(70);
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
    look: document.getElementById('look-note')?.textContent,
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
await page.click('#palette-picker .disclosure-btn');
await page.waitForTimeout(400); // outlast the .24s/.26s fold/drawer collapse transitions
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
