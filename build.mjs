// Build script: bundles the plugin main thread (code.ts) and the UI.
// The UI is bundled to a single JS string and inlined into ui.html so that
// Figma can load it as one self-contained document (figma.showUI(__html__)).
import esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, watch as fsWatch } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = __dirname;
const isWatch = process.argv.includes('--watch');

mkdirSync(resolve(root, 'dist'), { recursive: true });

const htmlTemplatePath = resolve(root, 'src/ui/index.html');
const PLACEHOLDER = '/*__UI_JS__*/';

async function buildCode() {
  await esbuild.build({
    entryPoints: [resolve(root, 'src/code.ts')],
    bundle: true,
    format: 'iife',
    target: 'es2019',
    outfile: resolve(root, 'dist/code.js'),
    logLevel: 'silent',
  });
}

async function buildUI() {
  const result = await esbuild.build({
    entryPoints: [resolve(root, 'src/ui/main.ts')],
    bundle: true,
    format: 'iife',
    target: 'es2019',
    write: false,
    logLevel: 'silent',
  });
  const js = result.outputFiles[0].text;
  const template = readFileSync(htmlTemplatePath, 'utf8');
  if (!template.includes(PLACEHOLDER)) {
    throw new Error(`UI template is missing ${PLACEHOLDER} placeholder`);
  }
  // Guard against accidentally breaking out of the <script> tag.
  const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
  const html = template.replace(PLACEHOLDER, safeJs);
  writeFileSync(resolve(root, 'dist/ui.html'), html, 'utf8');
}

async function buildHtmlBundle(entry, template, outfile) {
  const result = await esbuild.build({
    entryPoints: [resolve(root, entry)],
    bundle: true,
    format: 'iife',
    target: 'es2019',
    write: false,
    logLevel: 'silent',
  });
  const js = result.outputFiles[0].text;
  const tpl = readFileSync(resolve(root, template), 'utf8');
  if (!tpl.includes(PLACEHOLDER)) throw new Error(`${template} missing ${PLACEHOLDER}`);
  const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
  writeFileSync(resolve(root, outfile), tpl.replace(PLACEHOLDER, safeJs), 'utf8');
}

// Promo pages (for marketing screenshots only; not part of the plugin).
async function buildPromo() {
  try {
    await Promise.all([
      buildHtmlBundle('src/gallery/main.ts', 'src/gallery/index.html', 'dist/gallery.html'),
      buildHtmlBundle('src/gallery/shot.ts', 'src/gallery/shot.html', 'dist/shot.html'),
    ]);
  } catch {
    /* promo pages are optional */
  }
}

async function buildAll() {
  const start = Date.now();
  await Promise.all([buildCode(), buildUI(), buildPromo()]);
  console.log(`[build] done in ${Date.now() - start}ms`);
}

try {
  await buildAll();
} catch (err) {
  console.error('[build] failed:', err.message || err);
  if (!isWatch) process.exit(1);
}

if (isWatch) {
  console.log('[build] watching src/ for changes...');
  let timer = null;
  fsWatch(resolve(root, 'src'), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      buildAll().catch((err) => console.error('[build] failed:', err.message || err));
    }, 120);
  });
}
