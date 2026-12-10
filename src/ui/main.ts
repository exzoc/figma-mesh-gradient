// UI entry point: owns state (via History), favourites, the Canvas2D renderer,
// the control panel, and messaging with the plugin main thread.

import type { GradientState, Locks, PluginToUIMessage, ShapeStyle } from '../shared/types';
import {
  createDefaultState,
  randomizeState,
  applyCuratedPalette,
  regeneratePalette,
  setStructural,
  surpriseMe,
  withSeed,
  getPalette,
} from './state';
import { buildRenderSpec } from './spec';
import { renderPreview } from './renderer';
import { Controls, SliderKey, seedHex } from './controls';
import { History, Favorites } from './history';

const canvas = document.getElementById('preview') as HTMLCanvasElement;
const stage = document.querySelector('.stage') as HTMLElement;

const history = new History<GradientState>(randomizeState(createDefaultState()));
const favorites = new Favorites<GradientState>();

const state = () => history.get();

let rafId = 0;
function scheduleRender(): void {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    drawPreview();
  });
}

function fitPreview(): { cssW: number; cssH: number; bufW: number; bufH: number } {
  const pad = 48;
  const availW = Math.max(120, stage.clientWidth - pad);
  const availH = Math.max(120, stage.clientHeight - pad);
  const s = state();
  const aspect = s.width / s.height;
  let cssW = availW;
  let cssH = cssW / aspect;
  if (cssH > availH) { cssH = availH; cssW = cssH * aspect; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  return {
    cssW: Math.round(cssW), cssH: Math.round(cssH),
    bufW: Math.round(cssW * dpr), bufH: Math.round(cssH * dpr),
  };
}

function drawPreview(): void {
  const { cssW, cssH, bufW, bufH } = fitPreview();
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  // Assigning width/height reallocates the backing store even when unchanged.
  if (canvas.width !== bufW) canvas.width = bufW;
  if (canvas.height !== bufH) canvas.height = bufH;
  renderPreview(buildRenderSpec(state()), canvas);
}

// Favourite thumbnails are re-rendered only when the list changes, not on
// every slider tick (each one is a full blur render).
function refresh(): void {
  controls.sync(state(), { canUndo: history.canUndo(), canRedo: history.canRedo() });
  scheduleRender();
}

// A new generation goes onto the history stack; live tweaks replace in place.
function commit(next: GradientState): void { history.commit(next); refresh(); pulsePreview(); }
function replace(next: GradientState): void { history.replace(next); refresh(); }

/**
 * Cross-fade for the background switch: the current frame is copied onto an
 * overlay that dissolves while the new ground renders underneath.
 */
function fadeFromCurrent(): void {
  const fade = document.getElementById('fade') as HTMLCanvasElement;
  fade.width = canvas.width;
  fade.height = canvas.height;
  fade.style.width = canvas.style.width;
  fade.style.height = canvas.style.height;
  fade.getContext('2d')!.drawImage(canvas, 0, 0);
  fade.classList.remove('out');
  fade.style.opacity = '1';
  requestAnimationFrame(() => requestAnimationFrame(() => fade.classList.add('out')));
}

/** A soft breath on the preview so a new generation reads as a change, not a jump cut. */
function pulsePreview(): void {
  const wrap = document.querySelector('.canvas-wrap') as HTMLElement;
  wrap.classList.remove('pulse');
  void wrap.offsetWidth; // restart the animation if it's still mid-flight
  wrap.classList.add('pulse');
}

const controls = new Controls({
  onRandomize: () => commit(randomizeState(state())),
  onSurprise: () => commit(surpriseMe(state())),
  onPrev: () => { history.undo(); refresh(); },
  onNext: () => { history.redo(); refresh(); },
  onFavorite: () => { favorites.add(state()); flashFav(); renderFavorites(); controls.setFoldOpen('fold-favorites', true); },
  onCopySeed: () => void copyText(seedHex(state().seed)),
  onPasteSeed: () => void pasteSeed(),
  onPalette: (id) => commit(applyCuratedPalette(state(), getPalette(id))),
  onGenerate: () => commit(regeneratePalette(state())),
  onColorCount: (n) => commit(setStructural(state(), { colorCount: n })),
  onShapeStyle: (id: ShapeStyle) => commit(setStructural(state(), { shapeStyle: id })),
  onBackground: (bg) => {
    if (bg === (state().background ?? 'white')) return;
    fadeFromCurrent();
    commit(setStructural(state(), { background: bg }));
  },
  onSlider: (key: SliderKey, value) => {
    // Every slider is spec-only (live): geometry comes from the seed, and
    // cluster/turbulence/size are applied at spec build time.
    replace({ ...state(), [key]: value });
  },
  onToggleLock: (key: keyof Locks) => {
    const s = state();
    replace({ ...s, locks: { ...s.locks, [key]: !s.locks[key] } });
  },
  onSize: (width, height) => replace({ ...state(), width, height }),
  onExportPng: () => void exportPng(),
  onExportSvg: () => void exportSvg(),
  onAdd: () => void addToFigma(),
});

// ---------- favourites strip ----------

function renderFavorites(): void {
  const strip = document.getElementById('fav-strip') as HTMLElement;
  const items = favorites.all();
  controls.setFavoriteCount(items.length);
  strip.innerHTML = '';
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'fav-empty';
    empty.textContent = 'Nothing saved yet — use the star to keep a gradient.';
    strip.appendChild(empty);
    return;
  }
  items.forEach((fav, i) => {
    const box = document.createElement('div');
    box.className = 'fav-item';
    box.tabIndex = 0;
    box.setAttribute('role', 'button');
    box.setAttribute('aria-label', `Apply favorite ${i + 1}`);
    const c = document.createElement('canvas');
    const w = 62, h = 40;
    c.width = w * 2; c.height = h * 2;
    box.appendChild(c);
    renderPreview(buildRenderSpec({ ...fav, width: w, height: h }), c);
    box.addEventListener('click', () => commit({ ...fav }));
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit({ ...fav }); }
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = '×';
    del.title = 'Remove';
    del.setAttribute('aria-label', 'Remove favorite');
    del.addEventListener('click', (e) => { e.stopPropagation(); favorites.removeAt(i); renderFavorites(); });
    box.appendChild(del);
    strip.appendChild(box);
  });
}

function flashFav(): void {
  const btn = document.getElementById('btn-fav') as HTMLElement;
  btn.classList.add('on');
  setTimeout(() => btn.classList.remove('on'), 500);
}

// ---------- export / messaging ----------

async function exportPng(): Promise<void> {
  const s = state();
  const c = document.createElement('canvas');
  c.width = clampDim(s.width);
  c.height = clampDim(s.height);
  // Export on transparent alpha (the gradient, ready to place on any surface).
  renderPreview(buildRenderSpec(s), c, { transparent: true });
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (blob) downloadBlob(blob, fileName(s, 'png'));
}

function exportSvg(): void {
  post({ type: 'export-svg', spec: buildRenderSpec(state()) });
}

function addToFigma(): void {
  post({ type: 'create-composition', spec: buildRenderSpec(state()) });
}

function post(msg: unknown): void {
  parent.postMessage({ pluginMessage: msg }, '*');
}

window.addEventListener('message', (e: MessageEvent) => {
  const msg = e.data?.pluginMessage as PluginToUIMessage | undefined;
  if (msg && msg.type === 'svg-result') {
    downloadBlob(new Blob([msg.svg], { type: 'image/svg+xml' }), safe(msg.name) + '.svg');
  }
});

// ---------- helpers ----------

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    input.remove();
  }
  seedToast('copied');
}

async function pasteSeed(): Promise<void> {
  let text: string | null = null;
  try { text = await navigator.clipboard.readText(); } catch { text = null; }
  if (!text) { seedToast('blocked'); return; }
  const parsed = parseInt(text.trim().replace(/^#/, ''), 16);
  if (Number.isFinite(parsed)) commit(withSeed(state(), parsed));
  else seedToast('bad seed');
}

/** Confirms a clipboard action in place, on the seed chip itself. */
function seedToast(label: string): void {
  const el = document.getElementById('seed-val') as HTMLElement;
  const prev = el.textContent;
  el.textContent = label;
  setTimeout(() => { el.textContent = prev; }, 900);
}

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fileName(s: GradientState, ext: string): string {
  return `exzoc-gradient-${seedHex(s.seed)}.${ext}`;
}
function safe(name: string): string {
  return name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'exzoc-gradient';
}
function clampDim(v: number): number {
  return Math.max(64, Math.min(4096, Math.round(v)));
}

// ---------- keyboard ----------

window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.getAttribute('role') === 'slider')) return;
  if (e.key === 'r' || e.key === 'R') commit(randomizeState(state()));
  else if (e.key === 's' || e.key === 'S') commit(surpriseMe(state()));
  else if (e.key === 'ArrowLeft') { history.undo(); refresh(); }
  else if (e.key === 'ArrowRight') { history.redo(); refresh(); }
  else if (e.key === 'Enter') void addToFigma();
});

window.addEventListener('resize', () => scheduleRender());

renderFavorites();
refresh();
