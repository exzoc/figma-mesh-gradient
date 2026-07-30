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

(window as unknown as { renderShot: (cfg: ShotConfig) => void }).renderShot = render;
