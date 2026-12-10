// Builds the control panel once and syncs it with state. Favourites are owned
// by main.ts (they need the renderer), everything else lives here.
//
// Layout intent: the four controls that change a gradient's character (palette,
// composition, look, locks) are always visible; the ones consulted occasionally
// (texture detail, favourites, export size) are behind disclosures. Seed moved
// into the header chip — it is copied far more often than it is read.

import type { GradientState, Locks, ShapeStyle } from '../shared/types';
import { PalettePicker } from './palette-picker';
import { SHAPE_STYLES } from './state';
import { LOOK_DEFAULTS, type LookKey } from './looks';
import { actionIcon, compositionIcon, type ActionIcon } from './icons';

export type SliderKey = LookKey;

export interface ControlHandlers {
  onRandomize(): void;
  onSurprise(): void;
  onPrev(): void;
  onNext(): void;
  onFavorite(): void;
  onCopySeed(): void;
  onPasteSeed(): void;
  onPalette(id: string): void;
  onGenerate(): void;
  onColorCount(n: number): void;
  onShapeStyle(id: ShapeStyle): void;
  onBackground(bg: 'white' | 'black'): void;
  onSlider(key: SliderKey, value: number): void;
  onToggleLock(key: keyof Locks): void;
  onSize(width: number, height: number): void;
  onExportPng(): void;
  onExportSvg(): void;
  onAdd(): void;
}

/** `invert` shows 1 - value, so the slider reads the way its label does. */
interface SliderDef { key: SliderKey; label: string; hint: string; invert?: boolean; }

/** Primary sliders: the ones that change the composition's read. */
const SLIDERS: SliderDef[] = [
  { key: 'blur', label: 'Blur', hint: 'Softness of the glow' },
  { key: 'size', label: 'Size', hint: 'Shape scale' },
  { key: 'cluster', label: 'Spread', hint: 'How far shapes drift apart', invert: true },
  { key: 'rotation', label: 'Rotate', hint: 'Turn the whole composition' },
];

/** Secondary sliders: tuned once and then left alone. */
const SLIDERS_ADVANCED: SliderDef[] = [
  { key: 'intensity', label: 'Intensity', hint: 'Vividness of the shapes' },
  { key: 'saturation', label: 'Saturation', hint: 'Colour saturation' },
  { key: 'turbulence', label: 'Warp', hint: 'Noise displacement of contours' },
  { key: 'turbulenceScale', label: 'Scale', hint: 'Noise frequency: coarse to fine' },
];

interface LockDef { key: keyof Locks; label: string; icon: ActionIcon; }
const LOCKS: LockDef[] = [
  { key: 'composition', label: 'Composition', icon: 'lock-composition' },
  { key: 'colors', label: 'Colors', icon: 'lock-colors' },
  { key: 'shapes', label: 'Shapes', icon: 'lock-shapes' },
  { key: 'position', label: 'Position', icon: 'lock-position' },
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

const FOLD_KEY = 'exzoc-mesh.folds.v1';
const $ = (id: string) => document.getElementById(id) as HTMLElement;

export class Controls {
  private palettePicker: PalettePicker;
  private countSeg: HTMLElement[] = [];
  private bgSeg: HTMLElement[] = [];
  private styleTiles: HTMLElement[] = [];
  private sliders: Record<string, { set(pct: number): void; row: HTMLElement }> = {};
  private lockEls: Partial<Record<keyof Locks, HTMLElement>> = {};
  private presetEls: HTMLElement[] = [];
  private sizeW!: HTMLInputElement;
  private sizeH!: HTMLInputElement;
  private activeStyleLabel = '';

  constructor(private h: ControlHandlers) {
    this.palettePicker = new PalettePicker($('palette-picker'), $('palette-name'), h.onPalette);
    this.buildCountSeg();
    this.buildStyles();
    this.buildBackground();
    this.buildSliders($('sliders'), SLIDERS);
    this.buildSliders($('sliders-advanced'), SLIDERS_ADVANCED);
    this.buildLocks();
    this.buildPresets();
    this.buildIcons();
    this.restoreFolds();

    this.sizeW = $('size-w') as HTMLInputElement;
    this.sizeH = $('size-h') as HTMLInputElement;
    this.sizeW.addEventListener('change', () => this.commitSize());
    this.sizeH.addEventListener('change', () => this.commitSize());

    $('btn-seed').addEventListener('click', (e) => {
      if ((e as MouseEvent).shiftKey) h.onPasteSeed();
      else h.onCopySeed();
    });

    click('btn-randomize', h.onRandomize);
    click('btn-surprise', h.onSurprise);
    click('btn-prev', h.onPrev);
    click('btn-next', h.onNext);
    click('btn-fav', h.onFavorite);
    click('btn-generate', h.onGenerate);
    click('btn-export-png', h.onExportPng);
    click('btn-export-svg', h.onExportSvg);
    click('btn-add', h.onAdd);
  }

  /** Icons are injected rather than inlined in the HTML to keep markup readable. */
  private buildIcons(): void {
    const map: [string, ActionIcon][] = [
      ['btn-prev', 'undo'],
      ['btn-next', 'redo'],
      ['btn-surprise', 'sparkle'],
      ['btn-fav', 'star'],
    ];
    for (const [id, name] of map) $(id).innerHTML = `<span class="ic">${actionIcon(name)}</span>`;
    $('btn-randomize').innerHTML =
      `<span class="ic">${actionIcon('dice')}</span><span>Randomize</span>`;
    $('btn-export-png').innerHTML = `<span class="ic">${actionIcon('download')}</span><span>PNG</span>`;
    $('btn-export-svg').innerHTML = `<span class="ic">${actionIcon('download')}</span><span>SVG</span>`;
    $('btn-add').innerHTML = `<span class="ic">${actionIcon('plus')}</span><span>Add to Figma</span>`;
  }

  private buildCountSeg(): void {
    const seg = $('count-seg');
    for (let n = 2; n <= 4; n++) {
      const el = document.createElement('div');
      el.className = 'seg';
      el.textContent = String(n);
      el.dataset.n = String(n);
      el.title = `${n} colours`;
      el.addEventListener('click', () => this.h.onColorCount(n));
      seg.appendChild(el);
      this.countSeg.push(el);
    }
  }

  /** White / black ground as two literal swatches in the header. */
  private buildBackground(): void {
    const seg = $('bg-switch');
    for (const bg of ['white', 'black'] as const) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'bg-opt';
      el.dataset.bg = bg;
      el.title = bg === 'white' ? 'White background' : 'Black background';
      el.setAttribute('aria-label', el.title);
      el.innerHTML = `<i class="bg-dot ${bg}"></i>`;
      el.addEventListener('click', () => this.h.onBackground(bg));
      seg.appendChild(el);
      this.bgSeg.push(el);
    }
  }

  /** Shape styles as diagram tiles: the picture explains the style, the name doesn't. */
  private buildStyles(): void {
    const grid = $('style-grid');
    const note = $('style-name');
    for (const s of SHAPE_STYLES) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'style-tile';
      el.dataset.id = s.id;
      el.title = `${s.label} — ${s.hint}`;
      el.setAttribute('aria-label', s.label);
      el.innerHTML = compositionIcon(s.id);
      el.addEventListener('click', () => this.h.onShapeStyle(s.id));
      el.addEventListener('mouseenter', () => { note.textContent = s.label; });
      el.addEventListener('mouseleave', () => { note.textContent = this.activeStyleLabel; });
      grid.appendChild(el);
      this.styleTiles.push(el);
    }
  }

  /**
   * Recap-lab sliders: a pill track with a magenta fill and a pill thumb that
   * swells into a lens while held. Pointer capture keeps the drag alive however
   * far the cursor wanders off the track (the native range lost it).
   */
  private buildSliders(container: HTMLElement, defs: SliderDef[]): void {
    for (const def of defs) {
      const row = document.createElement('div');
      row.className = 'slider';
      row.title = def.hint + ' — double-click to reset';
      row.innerHTML =
        `<div class="slider-name">${def.label}</div>` +
        `<div class="rng" role="slider" tabindex="0" aria-label="${def.label}" aria-valuemin="0" aria-valuemax="100">` +
        `<span class="rng-track"></span><span class="rng-fill"></span><span class="rng-thumb"></span></div>` +
        `<div class="slider-val"></div>`;
      const rng = row.querySelector('.rng') as HTMLElement;
      const fill = row.querySelector('.rng-fill') as HTMLElement;
      const thumb = row.querySelector('.rng-thumb') as HTMLElement;
      const val = row.querySelector('.slider-val') as HTMLElement;
      const TW = 22;
      let pct = 50;
      const paint = () => {
        const run = Math.max(0, rng.clientWidth - TW);
        thumb.style.transform = `translateX(${(pct / 100) * run}px)`;
        fill.style.width = `${(pct / 100) * run + TW / 2}px`;
        val.textContent = String(pct);
        rng.setAttribute('aria-valuenow', String(pct));
      };
      const emit = (p: number) => {
        pct = Math.max(0, Math.min(100, Math.round(p)));
        paint();
        const v = pct / 100;
        this.h.onSlider(def.key, def.invert ? 1 - v : v);
      };
      const fromX = (x: number) => {
        const r = rng.getBoundingClientRect();
        emit(((x - r.left - TW / 2) / Math.max(1, r.width - TW)) * 100);
      };
      rng.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        rng.setPointerCapture(e.pointerId);
        rng.classList.add('drag');
        rng.focus();
        fromX(e.clientX);
      });
      rng.addEventListener('pointermove', (e) => { if (rng.hasPointerCapture(e.pointerId)) fromX(e.clientX); });
      const end = () => rng.classList.remove('drag');
      rng.addEventListener('pointerup', end);
      rng.addEventListener('pointercancel', end);
      rng.addEventListener('lostpointercapture', end);
      rng.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 10 : 1;
        const map: Record<string, number> = {
          ArrowLeft: pct - step, ArrowDown: pct - step, ArrowRight: pct + step, ArrowUp: pct + step, Home: 0, End: 100,
        };
        if (e.key in map) { e.preventDefault(); e.stopPropagation(); emit(map[e.key]); }
      });
      rng.addEventListener('dblclick', () => this.h.onSlider(def.key, LOOK_DEFAULTS[def.key]));
      new ResizeObserver(paint).observe(rng);
      container.appendChild(row);
      this.sliders[def.key] = { row, set: (p: number) => { if (p !== pct) { pct = p; paint(); } } };
    }
  }

  private buildLocks(): void {
    const row = $('locks');
    for (const def of LOCKS) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'lock';
      el.title = `Keep ${def.label.toLowerCase()} when randomizing`;
      el.setAttribute('aria-label', def.label);
      el.innerHTML = `<span class="ic">${actionIcon(def.icon)}</span>`;
      el.addEventListener('click', () => this.h.onToggleLock(def.key));
      row.appendChild(el);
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
      el.title = `${p.w} × ${p.h}`;
      el.addEventListener('click', () => this.h.onSize(p.w, p.h));
      grid.appendChild(el);
      this.presetEls.push(el);
    }
  }

  /**
   * Disclosure state survives reopening the plugin — it is a user preference.
   *
   * The <details> element itself is forced permanently open: the browser hides
   * a closed details' content the same way display:none does, which can't be
   * transitioned. `.is-open` drives the actual visual state instead, so
   * .fold-body's grid-rows can animate opening and closing.
   */
  private foldState: Record<string, boolean> = {};

  private restoreFolds(): void {
    const ids = ['fold-advanced', 'fold-favorites', 'fold-size'];
    try {
      this.foldState = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') as Record<string, boolean>;
    } catch { this.foldState = {}; }
    for (const id of ids) {
      const el = $(id) as HTMLDetailsElement;
      el.open = true;
      this.applyFold(el, !!this.foldState[id]);
      const summary = el.querySelector('summary') as HTMLElement;
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        this.setFoldOpen(id, !el.classList.contains('is-open'));
      });
    }
  }

  private applyFold(el: HTMLDetailsElement, open: boolean): void {
    el.classList.toggle('is-open', open);
    el.querySelector('summary')?.setAttribute('aria-expanded', String(open));
  }

  /** Opens or closes a fold programmatically (e.g. auto-reveal on save) as if the user had. */
  setFoldOpen(id: string, open: boolean): void {
    this.applyFold($(id) as HTMLDetailsElement, open);
    this.foldState[id] = open;
    try { localStorage.setItem(FOLD_KEY, JSON.stringify(this.foldState)); } catch { /* ignore */ }
  }

  private commitSize(): void {
    const w = clampInt(Number(this.sizeW.value), 64, 4096);
    const h = clampInt(Number(this.sizeH.value), 64, 4096);
    this.h.onSize(w, h);
  }

  sync(state: GradientState, hist: { canUndo: boolean; canRedo: boolean }): void {
    this.palettePicker.sync(state.paletteId, state.paletteName);
    this.countSeg.forEach((el) =>
      el.classList.toggle('active', Number(el.dataset.n) === state.colorCount));
    this.bgSeg.forEach((el) =>
      el.classList.toggle('active', el.dataset.bg === (state.background ?? 'white')));
    $('bg-switch').dataset.bg = state.background ?? 'white';
    this.styleTiles.forEach((el) =>
      el.classList.toggle('active', el.dataset.id === state.shapeStyle));

    const style = SHAPE_STYLES.find((s) => s.id === state.shapeStyle);
    this.activeStyleLabel = style?.label ?? state.shapeStyle;
    $('style-name').textContent = this.activeStyleLabel;

    for (const def of [...SLIDERS, ...SLIDERS_ADVANCED]) {
      const v = (state[def.key] as number | undefined) ?? LOOK_DEFAULTS[def.key];
      this.sliders[def.key].set(Math.round((def.invert ? 1 - v : v) * 100));
    }

    for (const def of LOCKS) {
      this.lockEls[def.key]?.classList.toggle('on', state.locks[def.key]);
    }

    this.presetEls.forEach((el) =>
      el.classList.toggle('active',
        Number(el.dataset.w) === state.width && Number(el.dataset.h) === state.height));
    if (document.activeElement !== this.sizeW) this.sizeW.value = String(state.width);
    if (document.activeElement !== this.sizeH) this.sizeH.value = String(state.height);

    const size = `${state.width} × ${state.height}`;
    $('palette-current').style.background =
      `linear-gradient(100deg, ${state.paletteColors.join(', ')})`;
    $('seed-val').textContent = seedHex(state.seed);
    $('size-note').textContent = size;
    $('badge-size').textContent = size;
    $('badge-style').textContent = this.activeStyleLabel;
    $('badge-palette').textContent = state.paletteName;

    ($('btn-prev') as HTMLButtonElement).disabled = !hist.canUndo;
    ($('btn-next') as HTMLButtonElement).disabled = !hist.canRedo;
  }

  /** Favourite count lives in the disclosure summary so it reads while collapsed. */
  setFavoriteCount(n: number): void {
    $('fav-count').textContent = String(n);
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
