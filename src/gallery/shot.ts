// Single full-window render, driven from Playwright via window.renderShot(cfg).
// Used to produce exact-size marketing assets (cover, screenshots, icon).

import type { GradientState } from '../shared/types';
import { createDefaultState, applyCuratedPalette } from '../ui/state';
import { getPalette } from '../ui/palettes';
import { buildRenderSpec } from '../ui/spec';
import { renderPreview } from '../ui/renderer';

interface ShotConfig {
  state?: Partial<GradientState>;
  palette?: string;
  wordmark?: boolean;
  transparent?: boolean;
}

function render(cfg: ShotConfig): void {
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = 2;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.width = w * dpr;
  canvas.height = h * dpr;

  let s = createDefaultState();
  s = { ...s, ...(cfg.state || {}) };
  s = applyCuratedPalette(s, getPalette(cfg.palette || 'spectrum'));

  renderPreview(buildRenderSpec({ ...s, width: w, height: h }), canvas,
    { transparent: !!cfg.transparent });

  const mark = document.getElementById('wordmark') as HTMLElement;
  mark.style.display = cfg.wordmark ? 'flex' : 'none';
}

/**
 * Contact sheet of candidate frames, so promo shots can be chosen by looking at
 * a grid instead of rendering one guess at a time.
 */
function renderSheet(items: { label: string; cfg: ShotConfig }[], cols: number,
                     cellW: number, cellH: number): void {
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  canvas.style.display = 'none';
  const sheet = document.getElementById('sheet') as HTMLElement;
  sheet.classList.add('on');
  sheet.style.gridTemplateColumns = `repeat(${cols}, ${cellW}px)`;
  sheet.innerHTML = '';

  for (const item of items) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    const c = document.createElement('canvas');
    const dpr = 2;
    c.style.width = cellW + 'px';
    c.style.height = cellH + 'px';
    c.width = cellW * dpr;
    c.height = cellH * dpr;
    cell.appendChild(c);

    let s = createDefaultState();
    s = { ...s, ...(item.cfg.state || {}) };
    s = applyCuratedPalette(s, getPalette(item.cfg.palette || 'signature'));
    renderPreview(buildRenderSpec({ ...s, width: cellW, height: cellH }), c);

    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.textContent = item.label;
    cell.appendChild(cap);
    sheet.appendChild(cell);
  }
}

const api = window as unknown as {
  renderShot: (cfg: ShotConfig) => void;
  renderSheet: typeof renderSheet;
};
api.renderShot = render;
api.renderSheet = renderSheet;
