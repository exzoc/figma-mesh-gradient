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
import { LOOK_PRESETS, LOOK_DEFAULTS, matchLook, type LookKey } from './looks';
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
  onLook(id: string): void;
  onSlider(key: SliderKey, value: number): void;
  onToggleLock(key: keyof Locks): void;
  onSize(width: number, height: number): void;
  onExportPng(): void;
  onExportSvg(): void;
  onAdd(): void;
}

interface SliderDef { key: SliderKey; label: string; hint: string; }

/** Primary sliders: the ones that change the composition's read. */
const SLIDERS: SliderDef[] = [
  { key: 'blur', label: 'Blur', hint: 'Softness of the glow' },
  { key: 'intensity', label: 'Intensity', hint: 'Vividness of the shapes' },
  { key: 'size', label: 'Size', hint: 'Shape scale' },
  { key: 'cluster', label: 'Cluster', hint: 'How tightly shapes pack together' },
];

/** Secondary sliders: texture, tuned once and then left alone. */
const SLIDERS_ADVANCED: SliderDef[] = [
  { key: 'turbulence', label: 'Warp', hint: 'Noise displacement of contours' },
  { key: 'turbulenceScale', label: 'Scale', hint: 'Noise frequency: coarse to fine' },
  { key: 'noise', label: 'Grain', hint: 'Film grain amount' },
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
  private styleTiles: HTMLElement[] = [];
  private lookChips: HTMLElement[] = [];
  private sliderInputs: Record<string, HTMLInputElement> = {};
  private sliderVals: Record<string, HTMLElement> = {};
  private lockEls: Partial<Record<keyof Locks, HTMLElement>> = {};
  private presetEls: HTMLElement[] = [];
  private sizeW!: HTMLInputElement;
  private sizeH!: HTMLInputElement;
  private activeStyleLabel = '';

  constructor(private h: ControlHandlers) {
    this.palettePicker = new PalettePicker($('palette-picker'), $('palette-name'), h.onPalette);
    this.buildCountSeg();
    this.buildStyles();
    this.buildLooks();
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

  private buildLooks(): void {
    const wrap = $('look-presets');
    for (const p of LOOK_PRESETS) {
      const el = document.createElement('div');
      el.className = 'chip';
      el.textContent = p.label;
      el.dataset.id = p.id;
      el.title = p.hint;
      el.addEventListener('click', () => this.h.onLook(p.id));
      wrap.appendChild(el);
      this.lookChips.push(el);
    }
  }

  private buildSliders(container: HTMLElement, defs: SliderDef[]): void {
    for (const def of defs) {
      const wrap = document.createElement('div');
      wrap.className = 'slider';
      wrap.title = def.hint + ' — double-click to reset';

      const name = document.createElement('div');
      name.className = 'slider-name';
      name.textContent = def.label;

      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0'; input.max = '100'; input.step = '1';
      input.setAttribute('aria-label', def.label);
      input.addEventListener('input', () => this.h.onSlider(def.key, Number(input.value) / 100));
      // Blur first: sync() intentionally skips writing input.value while it has
      // focus (so a live drag isn't fought), which would otherwise leave the
      // thumb stuck wherever the reset-triggering click landed on the track.
      input.addEventListener('dblclick', () => {
        input.blur();
        this.h.onSlider(def.key, LOOK_DEFAULTS[def.key]);
      });

      const val = document.createElement('div');
      val.className = 'slider-val';

      wrap.appendChild(name);
      wrap.appendChild(input);
      wrap.appendChild(val);
      container.appendChild(wrap);
      this.sliderInputs[def.key] = input;
      this.sliderVals[def.key] = val;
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
    this.styleTiles.forEach((el) =>
      el.classList.toggle('active', el.dataset.id === state.shapeStyle));

    const style = SHAPE_STYLES.find((s) => s.id === state.shapeStyle);
    this.activeStyleLabel = style?.label ?? state.shapeStyle;
    $('style-name').textContent = this.activeStyleLabel;

    const look = matchLook(state);
    this.lookChips.forEach((el) => el.classList.toggle('active', el.dataset.id === look));
    $('look-note').textContent = look
      ? (LOOK_PRESETS.find((p) => p.id === look) as { label: string }).label
      : 'Custom';

    for (const def of [...SLIDERS, ...SLIDERS_ADVANCED]) {
      const pct = Math.round((state[def.key] as number) * 100);
      const input = this.sliderInputs[def.key];
      if (document.activeElement !== input) input.value = String(pct);
      input.style.setProperty('--p', String(pct));
      this.sliderVals[def.key].textContent = String(pct);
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
