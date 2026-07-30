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

const HERO: Variant = {
  seed: 0x7ac3f1, style: 'stack', palette: 'spectrum', label: 'Spectrum',
  over: { turbulence: 0.3, turbulenceScale: 0.42, cluster: 0.5, size: 0.72, blur: 0.55, intensity: 0.95, noise: 0.32 },
};

const TILES: Variant[] = [
  { seed: 0x11a2, style: 'single', palette: 'punch', label: 'Single · Punch',
    over: { turbulence: 0.55, turbulenceScale: 0.38, size: 0.82, blur: 0.5, cluster: 0.6 } },
  { seed: 0x2b77, style: 'spectrum', palette: 'signature', label: 'Spectrum · Signature',
    over: { turbulence: 0.16, turbulenceScale: 0.4, size: 0.66, blur: 0.5, cluster: 0.5 } },
  { seed: 0x3c19, style: 'duo', palette: 'electric', label: 'Duo · Electric',
    over: { turbulence: 0.36, turbulenceScale: 0.5, size: 0.62, blur: 0.52, cluster: 0.5 } },
  { seed: 0x4d5e, style: 'orbit', palette: 'neon', label: 'Orbit · Neon',
    over: { turbulence: 0.32, turbulenceScale: 0.45, size: 0.6, blur: 0.5, cluster: 0.45 } },
  { seed: 0x5f0a, style: 'stack', palette: 'sunset', label: 'Stack · Sunset',
    over: { turbulence: 0.24, turbulenceScale: 0.4, size: 0.66, blur: 0.5, cluster: 0.55 } },
  { seed: 0x6b2d, style: 'scatter', palette: 'aurora', label: 'Scatter · Aurora',
    over: { turbulence: 0.42, turbulenceScale: 0.5, size: 0.5, blur: 0.5, cluster: 0.32 } },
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
