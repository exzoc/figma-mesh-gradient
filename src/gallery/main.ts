// Promo gallery: renders a curated set of compositions using the real engine,
// for producing marketing screenshots / the plugin cover. Not shipped with the
// plugin itself — built to dist/gallery.html for local screenshotting.

import type { GradientState, ShapeStyle } from '../shared/types';
import { createDefaultState, applyCuratedPalette } from '../ui/state';
import { getPalette } from '../ui/palettes';
import { buildRenderSpec } from '../ui/spec';
import { renderPreview } from '../ui/renderer';

interface Variant {
  seed: number;
  style: ShapeStyle;
  palette: string;
  over: Partial<GradientState>;
  label: string;
}

function makeState(v: Variant): GradientState {
  let s = createDefaultState();
  s = { ...s, seed: v.seed >>> 0, shapeStyle: v.style, ...v.over };
  s = applyCuratedPalette(s, getPalette(v.palette));
  return s;
}

function renderInto(canvas: HTMLCanvasElement, state: GradientState, w: number, h: number): void {
  const dpr = 2;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  renderPreview(buildRenderSpec({ ...state, width: w, height: h }), canvas);
}

function card(state: GradientState, w: number, h: number, label?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'card';
  const canvas = document.createElement('canvas');
  el.appendChild(canvas);
  if (label) {
    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.textContent = label;
    el.appendChild(tag);
  }
  renderInto(canvas, state, w, h);
  return el;
}

// Shared look — the zone the engine reads best in (see scripts/screenshots.mjs).
const LOOK = {
  blur: 0.7, intensity: 1, size: 1, cluster: 0.44,
  turbulence: 0.28, turbulenceScale: 0.36, noise: 0.3,
};

const HERO: Variant = {
  seed: 0x51e3c4, style: 'spectrum', palette: 'signature', label: 'Spectrum',
  over: { ...LOOK },
};

const TILES: Variant[] = [
  { seed: 0x51e3c4, style: 'stack', palette: 'aurora', label: 'Stack · Aurora', over: { ...LOOK } },
  { seed: 0x2b77a1, style: 'duo', palette: 'electric', label: 'Duo · Electric', over: { ...LOOK } },
  { seed: 0x51e3c4, style: 'scatter', palette: 'signature', label: 'Scatter · Signature', over: { ...LOOK } },
  { seed: 0x7ac3f1, style: 'stack', palette: 'magenta-neon', label: 'Stack · Magenta Neon', over: { ...LOOK } },
  { seed: 0x7ac3f1, style: 'duo', palette: 'ocean', label: 'Duo · Ocean', over: { ...LOOK } },
  { seed: 0x7ac3f1, style: 'single', palette: 'punch', label: 'Single · Punch',
    over: { ...LOOK, cluster: 0.6 } },
];

function build(): void {
  const root = document.getElementById('root') as HTMLElement;

  const hero = document.createElement('div');
  hero.className = 'hero card';
  const heroCanvas = document.createElement('canvas');
  hero.appendChild(heroCanvas);
  const mark = document.createElement('div');
  mark.className = 'wordmark';
  mark.innerHTML = `<span class="dot"></span><b>Exzoc</b> <span class="sub">Mesh Gradient Generator</span>`;
  hero.appendChild(mark);
  root.appendChild(hero);
  renderInto(heroCanvas, makeState(HERO), 1120, 460);

  const grid = document.createElement('div');
  grid.className = 'grid';
  root.appendChild(grid);
  for (const v of TILES) {
    const c = card(makeState(v), 352, 230, v.label);
    grid.appendChild(c);
  }
}

build();
