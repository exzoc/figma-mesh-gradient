// Builds the control panel once and syncs it with state. Favourites are owned
// by main.ts (they need the renderer), everything else lives here.

import type { GradientState, Locks, ShapeStyle } from '../shared/types';
import { PALETTES } from './palettes';
import { SHAPE_STYLES } from './state';

export type SliderKey =
  | 'blur' | 'intensity' | 'size' | 'cluster' | 'turbulence' | 'turbulenceScale' | 'noise';

export interface ControlHandlers {
  onRandomize(): void;
  onPrev(): void;
  onNext(): void;
  onFavorite(): void;
  onCopySeed(): void;
  onPasteSeed(): void;
  onPalette(id: string): void;
  onGenerate(): void;
  onColorCount(n: number): void;
  onShapeStyle(id: ShapeStyle): void;
  onSlider(key: SliderKey, value: number): void;
  onToggleLock(key: keyof Locks): void;
  onSize(width: number, height: number): void;
  onExportPng(): void;
  onExportSvg(): void;
  onAdd(): void;
}

interface SliderDef { key: SliderKey; label: string; }
const SLIDERS: SliderDef[] = [
  { key: 'blur', label: 'Blur' },
  { key: 'intensity', label: 'Intensity' },
  { key: 'size', label: 'Size' },
  { key: 'cluster', label: 'Cluster' },
  { key: 'turbulence', label: 'Turbulence' },
  { key: 'turbulenceScale', label: 'Turb. scale' },
  { key: 'noise', label: 'Grain' },
];

interface LockDef { key: keyof Locks; label: string; ic: string; }
const LOCKS: LockDef[] = [
  { key: 'composition', label: 'Composition', ic: '🧩' },
  { key: 'colors', label: 'Colors', ic: '🎨' },
  { key: 'shapes', label: 'Shapes', ic: '⬭' },
  { key: 'position', label: 'Position', ic: '✥' },
];

interface Preset { label: string; w: number; h: number; }
const PRESETS: Preset[] = [
  { label: '16:9', w: 1600, h: 900 },
  { label: '16:10', w: 1600, h: 1000 },
  { label: '1:1', w: 1200, h: 1200 },
  { label: '3:2', w: 1500, h: 1000 },
  { label: '4:5', w: 1080, h: 1350 },
  { label: '9:16', w: 1080, h: 1920 },
];

const $ = (id: string) => document.getElementById(id) as HTMLElement;

export class Controls {
  private paletteChips: HTMLElement[] = [];
  private countSeg: HTMLElement[] = [];
  private styleChips: HTMLElement[] = [];
  private sliderInputs: Record<string, HTMLInputElement> = {};
  private sliderVals: Record<string, HTMLElement> = {};
  private lockEls: Partial<Record<keyof Locks, HTMLElement>> = {};
  private presetEls: HTMLElement[] = [];
  private sizeW!: HTMLInputElement;
  private sizeH!: HTMLInputElement;

  constructor(private h: ControlHandlers) {
    this.buildPalettes();
    this.buildCountSeg();
    this.buildStyles();
    this.buildSliders();
    this.buildLocks();
    this.buildPresets();

    this.sizeW = $('size-w') as HTMLInputElement;
    this.sizeH = $('size-h') as HTMLInputElement;
    this.sizeW.addEventListener('change', () => this.commitSize());
    this.sizeH.addEventListener('change', () => this.commitSize());

    click('btn-randomize', h.onRandomize);
    click('btn-prev', h.onPrev);
    click('btn-next', h.onNext);
    click('btn-fav', h.onFavorite);
    click('btn-copy-seed', h.onCopySeed);
    click('btn-paste-seed', h.onPasteSeed);
    click('btn-generate', h.onGenerate);
    click('btn-export-png', h.onExportPng);
    click('btn-export-svg', h.onExportSvg);
    click('btn-add', h.onAdd);
  }

  private buildPalettes(): void {
    const grid = $('palette-grid');
    for (const p of PALETTES) {
      const el = document.createElement('div');
      el.className = 'swatch';
      el.title = p.name;
      el.dataset.id = p.id;
      el.style.background = `linear-gradient(120deg, ${p.colors.join(', ')})`;
      el.addEventListener('click', () => this.h.onPalette(p.id));
      grid.appendChild(el);
      this.paletteChips.push(el);
    }
  }

  private buildCountSeg(): void {
    const seg = $('count-seg');
    for (let n = 2; n <= 4; n++) {
      const el = document.createElement('div');
      el.className = 'seg';
      el.textContent = String(n);
      el.dataset.n = String(n);
      el.addEventListener('click', () => this.h.onColorCount(n));
      seg.appendChild(el);
      this.countSeg.push(el);
    }
  }

  private buildStyles(): void {
    const grid = $('style-grid');
    for (const s of SHAPE_STYLES) {
      const el = document.createElement('div');
      el.className = 'chip';
      el.textContent = s.label;
      el.dataset.id = s.id;
      el.addEventListener('click', () => this.h.onShapeStyle(s.id));
      grid.appendChild(el);
      this.styleChips.push(el);
    }
  }

  private buildSliders(): void {
    const container = $('sliders');
    for (const def of SLIDERS) {
      const wrap = document.createElement('div');
      wrap.className = 'slider';
      const head = document.createElement('div');
      head.className = 'slider-head';
      const name = document.createElement('div');
      name.className = 'slider-name';
      name.textContent = def.label;
      const val = document.createElement('div');
      val.className = 'slider-val';
      head.appendChild(name); head.appendChild(val);
      const input = document.createElement('input');
      input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1';
      input.addEventListener('input', () => this.h.onSlider(def.key, Number(input.value) / 100));
      wrap.appendChild(head); wrap.appendChild(input);
      container.appendChild(wrap);
      this.sliderInputs[def.key] = input;
      this.sliderVals[def.key] = val;
    }
  }

  private buildLocks(): void {
    const grid = $('locks');
    for (const def of LOCKS) {
      const el = document.createElement('div');
      el.className = 'lock';
      el.innerHTML = `<span class="ic">${def.ic}</span><span>${def.label}</span>`;
      el.addEventListener('click', () => this.h.onToggleLock(def.key));
      grid.appendChild(el);
      this.lockEls[def.key] = el;
    }
  }

  private buildPresets(): void {
    const grid = $('preset-grid');
    for (const p of PRESETS) {
      const el = document.createElement('div');
      el.className = 'preset';
      el.textContent = p.label;
      el.dataset.w = String(p.w);
      el.dataset.h = String(p.h);
      el.addEventListener('click', () => this.h.onSize(p.w, p.h));
      grid.appendChild(el);
      this.presetEls.push(el);
    }
  }

  private commitSize(): void {
    const w = clampInt(Number(this.sizeW.value), 64, 4096);
    const h = clampInt(Number(this.sizeH.value), 64, 4096);
    this.h.onSize(w, h);
  }

  sync(state: GradientState, hist: { canUndo: boolean; canRedo: boolean }): void {
    this.paletteChips.forEach((el) =>
      el.classList.toggle('active', el.dataset.id === state.paletteId));
    this.countSeg.forEach((el) =>
      el.classList.toggle('active', Number(el.dataset.n) === state.colorCount));
    this.styleChips.forEach((el) =>
      el.classList.toggle('active', el.dataset.id === state.shapeStyle));

    for (const def of SLIDERS) {
      const v = state[def.key] as number;
      const pct = Math.round(v * 100);
      const input = this.sliderInputs[def.key];
      if (document.activeElement !== input) input.value = String(pct);
      this.sliderVals[def.key].textContent = `${pct}%`;
    }

    for (const def of LOCKS) {
      this.lockEls[def.key]?.classList.toggle('on', state.locks[def.key]);
    }

    this.presetEls.forEach((el) =>
      el.classList.toggle('active',
        Number(el.dataset.w) === state.width && Number(el.dataset.h) === state.height));
    if (document.activeElement !== this.sizeW) this.sizeW.value = String(state.width);
    if (document.activeElement !== this.sizeH) this.sizeH.value = String(state.height);

    ($('seed-val') as HTMLElement).textContent = seedHex(state.seed);
    ($('badge-size') as HTMLElement).textContent = `${state.width} × ${state.height}`;
    ($('badge-style') as HTMLElement).textContent = state.shapeStyle;

    ($('btn-prev') as HTMLButtonElement).disabled = !hist.canUndo;
    ($('btn-next') as HTMLButtonElement).disabled = !hist.canRedo;
  }
}

function click(id: string, fn: () => void): void {
  ($(id) as HTMLButtonElement).addEventListener('click', fn);
}
function clampInt(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.round(v)));
}
export function seedHex(seed: number): string {
  return (seed >>> 0).toString(16).padStart(6, '0').slice(-6);
}
