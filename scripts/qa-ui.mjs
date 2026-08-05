// Behavioural regression test over dist/ui.html. check-ui.mjs exercises the
// panel and fails only on a thrown error or scroll overflow; this script
// asserts the actual resulting state after each interaction (e.g. a slider's
// reset lands the thumb on the right value, adding a favorite reveals it),
// so it catches logic/UX regressions that never throw. Run after building:
// node scripts/qa-ui.mjs
import { chromium } from 'playwright';
import { pathToFileURL, fileURLToPath } from 'url';
import { resolve, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const uiUrl = pathToFileURL(resolve(root, 'dist/ui.html')).href;

const failures = [];
function check(label, cond) {
  if (!cond) failures.push(label);
  console.log((cond ? 'OK   ' : 'FAIL ') + label);
}
async function step(label, fn) {
  try {
    await fn();
  } catch (e) {
    failures.push(label + ' (threw: ' + e.message.split('\n')[0] + ')');
    console.log('FAIL ' + label + ' — threw: ' + e.message.split('\n')[0]);
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
const page = await ctx.newPage();

const consoleErrors = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => consoleErrors.push(String(err)));

await page.addInitScript(() => {
  window.__posted = [];
  const orig = window.postMessage.bind(window);
  window.postMessage = (data, origin, ...rest) => {
    window.__posted.push(data);
    return orig(data, origin, ...rest);
  };
});

await page.setViewportSize({ width: 900, height: 720 });
await page.goto(uiUrl);
await page.waitForTimeout(300);

// ---------- initial state ----------
check('no console errors on load', consoleErrors.length === 0);
const seed0 = await page.textContent('#seed-val');
check('seed shows a 6-hex value on load', /^[0-9a-f]{6}$/.test(seed0));

// ---------- randomize ----------
await step('randomize / undo / redo', async () => {
  await page.click('#btn-randomize');
  await page.waitForTimeout(50);
  const seed1 = await page.textContent('#seed-val');
  check('randomize changes the seed', seed1 !== seed0);
  check('undo enabled after first randomize', !(await page.isDisabled('#btn-prev')));

  await page.click('#btn-prev');
  await page.waitForTimeout(50);
  check('undo restores previous seed', (await page.textContent('#seed-val')) === seed0);
  check('redo enabled after undo', !(await page.isDisabled('#btn-next')));
  await page.click('#btn-next');
  await page.waitForTimeout(50);
  check('redo restores the randomized seed', (await page.textContent('#seed-val')) === seed1);
});

await step('surprise me', async () => {
  const before = await page.textContent('#seed-val');
  await page.click('#btn-surprise');
  await page.waitForTimeout(50);
  check('surprise changes the seed', (await page.textContent('#seed-val')) !== before);
});

await step('keyboard shortcuts', async () => {
  const before = await page.textContent('#seed-val');
  await page.keyboard.press('r');
  await page.waitForTimeout(50);
  const afterR = await page.textContent('#seed-val');
  check('"R" keyboard shortcut randomizes', afterR !== before);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(50);
  check('ArrowLeft undoes via keyboard', (await page.textContent('#seed-val')) === before);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(50);
  check('ArrowRight redoes via keyboard', (await page.textContent('#seed-val')) === afterR);
});

await step('palette picker: quick strip', async () => {
  const quickSwatches = await page.$$('#palette-picker .swatch-grid .swatch');
  check('quick palette strip has swatches', quickSwatches.length > 0);
  await quickSwatches[1].click();
  await page.waitForTimeout(50);
  const paletteName1 = await page.textContent('#palette-name');
  check('picking a quick palette updates the name label', paletteName1.length > 0);
  check('picking a palette updates the stage badge', (await page.textContent('#badge-palette')) === paletteName1);
});

await step('palette picker: "All palettes" disclosure', async () => {
  await page.click('.disclosure-btn');
  await page.waitForTimeout(50);
  check('All palettes disclosure opens the drawer',
    await page.evaluate(() => document.querySelector('.palette-drawer').classList.contains('open')));
  const drawerSwatches = await page.$$('.palette-drawer .swatch');
  check('drawer lists additional palettes', drawerSwatches.length > 0);
  await drawerSwatches[0].click();
  await page.waitForTimeout(50);
  check('drawer stays open after picking a hidden palette',
    await page.evaluate(() => document.querySelector('.palette-drawer').classList.contains('open')));
});

await step('color count segmented control', async () => {
  await page.click('#count-seg .seg[data-n="4"]');
  await page.waitForTimeout(50);
  check('color count segment 4 becomes active', await page.evaluate(() =>
    document.querySelector('#count-seg .seg[data-n="4"]').classList.contains('active')));
});

await step('regenerate palette (New)', async () => {
  await page.click('#btn-generate');
  await page.waitForTimeout(50);
  check('New keeps a palette name displayed', (await page.textContent('#palette-name')).length > 0);
});

await step('composition style tiles', async () => {
  const tiles = await page.$$('#style-grid .style-tile');
  check('composition grid has 7 style tiles', tiles.length === 7);
  await tiles[2].click();
  await page.waitForTimeout(50);
  check('clicking a composition tile marks it active', await page.evaluate(() =>
    [...document.querySelectorAll('#style-grid .style-tile')].some((t) => t.classList.contains('active'))));
});

await step('look presets', async () => {
  await page.click('#look-presets .chip[data-id="punchy"]');
  await page.waitForTimeout(50);
  check('Punchy look preset is reflected in the note', (await page.textContent('#look-note')) === 'Punchy');
  const blurVal = await page.$eval('#sliders .slider input', (el) => el.value);
  check('Punchy preset moves the Blur slider to 52', Number(blurVal) === 52);
});

await step('sliders: manual drag + dblclick reset', async () => {
  const blurInput = await page.$('#sliders .slider input');
  await blurInput.evaluate((el) => { el.value = '10'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(50);
  check('manual slider edit breaks the preset match (Custom)', (await page.textContent('#look-note')) === 'Custom');
  await blurInput.dblclick();
  await page.waitForTimeout(50);
  const val = await blurInput.inputValue();
  check('double-click resets the Blur *input value* to Balanced default (70)', val === '70');
  const pct = await blurInput.evaluate((el) => el.style.getPropertyValue('--p'));
  check('double-click reset updates the track fill (--p) to 70', pct.trim() === '70');
});

await step('advanced sliders disclosure', async () => {
  const before = await page.evaluate(() => document.querySelector('#fold-advanced').classList.contains('is-open'));
  await page.click('#fold-advanced summary');
  await page.waitForTimeout(300); // grid-rows transition
  const after = await page.evaluate(() => document.querySelector('#fold-advanced').classList.contains('is-open'));
  check('Texture & detail disclosure toggles open', after !== before);
  const ariaAfter = await page.evaluate(() =>
    document.querySelector('#fold-advanced summary').getAttribute('aria-expanded'));
  check('Texture & detail summary reflects aria-expanded', ariaAfter === String(after));
});

await step('locks', async () => {
  const lockEls = await page.$$('#locks .lock');
  check('four lock buttons exist', lockEls.length === 4);
  await lockEls[0].click();
  await page.waitForTimeout(50);
  check('clicking a lock toggles it on', await lockEls[0].evaluate((el) => el.classList.contains('on')));
});

await step('favorites: add auto-opens the disclosure', async () => {
  await page.click('#btn-fav');
  await page.waitForTimeout(600); // flash animation
  const open = await page.evaluate(() => document.querySelector('#fold-favorites').classList.contains('is-open'));
  check('adding a favorite auto-opens the Favorites disclosure', open);
  check('adding a favorite increments the count', (await page.textContent('#fav-count')) === '1');
  const favItems = await page.$$('#fav-strip .fav-item');
  check('favorite strip renders the saved item', favItems.length === 1);
});

await step('favorites: apply via keyboard, then remove', async () => {
  const box = await page.$('#fav-strip .fav-item');
  check('favorite card is keyboard-focusable', await box.evaluate((el) => el.tabIndex === 0));
  const del = await page.$('#fav-strip .fav-item .del');
  check('delete control is a real <button>', await del.evaluate((el) => el.tagName === 'BUTTON'));
  await del.focus();
  await page.waitForTimeout(250); // let the opacity transition settle
  const opacityOnFocus = await del.evaluate((el) => getComputedStyle(el).opacity);
  check('delete button becomes visible on keyboard focus', opacityOnFocus === '1');
  await page.click('#fav-strip .fav-item .del');
  await page.waitForTimeout(50);
  check('removing a favorite decrements the count', (await page.textContent('#fav-count')) === '0');
  check('favorite strip shows empty state after removal', !!(await page.$('.fav-empty')));
});

await step('export size', async () => {
  await page.evaluate(() => { document.querySelector('#fold-size').classList.add('is-open'); });
  await page.click('.preset[data-w="1080"][data-h="1920"]');
  await page.waitForTimeout(50);
  check('size preset 9:16 updates the note', (await page.textContent('#size-note')) === '1080 × 1920');
  check('size preset updates the stage badge', (await page.textContent('#badge-size')) === '1080 × 1920');
  await page.fill('#size-w', '800');
  await page.$eval('#size-w', (el) => el.dispatchEvent(new Event('change', { bubbles: true })));
  await page.waitForTimeout(50);
  check('custom width input commits a new size', (await page.textContent('#size-note')).startsWith('800'));
});

await step('seed copy shows a toast', async () => {
  const before = await page.textContent('#seed-val');
  await page.click('#btn-seed');
  await page.waitForTimeout(50);
  check('copying the seed shows a confirmation toast', (await page.textContent('#seed-val')) === 'copied');
  await page.waitForTimeout(1000);
  check('seed label restores after the toast', (await page.textContent('#seed-val')) === before);
});

await step('export PNG triggers a download', async () => {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }),
    page.click('#btn-export-png'),
  ]);
  check('PNG export triggers a download', download.suggestedFilename().endsWith('.png'));
});

await step('export SVG posts a message to the host', async () => {
  await page.click('#btn-export-svg');
  await page.waitForTimeout(50);
  check('SVG export posts an export-svg message', await page.evaluate(() =>
    window.__posted.some((m) => m?.pluginMessage?.type === 'export-svg')));
});

await step('Add to Figma posts a message to the host', async () => {
  await page.click('#btn-add');
  await page.waitForTimeout(50);
  check('Add to Figma posts a create-composition message', await page.evaluate(() =>
    window.__posted.some((m) => m?.pluginMessage?.type === 'create-composition')));
});

await step('fold state persists across reload', async () => {
  const advBefore = await page.evaluate(() => document.querySelector('#fold-advanced').classList.contains('is-open'));
  await page.reload();
  await page.waitForTimeout(300);
  const advAfter = await page.evaluate(() => document.querySelector('#fold-advanced').classList.contains('is-open'));
  check('fold state persists across reload (localStorage)', advAfter === advBefore);
});

check('no console errors accumulated during the whole run', consoleErrors.length === 0);
if (consoleErrors.length) console.log('console errors:', consoleErrors);

await browser.close();

console.log('\n' + '='.repeat(50));
if (failures.length) {
  console.log(`${failures.length} FAILURE(S):`);
  failures.forEach((f) => console.log(' - ' + f));
  process.exit(1);
} else {
  console.log('ALL CHECKS PASSED');
}
