// Default state + the generation orchestration (deterministic from the seed).

import type { GradientState, ShapeStyle } from '../shared/types';
import { Rng, randomSeed } from './rng';
import { generatePalette, getPalette, randomPalette, Palette } from './palettes';
import { generateShapes } from './shapes';
import { LOOK_DEFAULTS } from './looks';

export function createDefaultState(): GradientState {
  const base: GradientState = {
    seed: 0x51a2f,
    shapeStyle: 'auto',
    colorCount: 3,
    paletteId: 'generated',
    paletteName: 'Trio',
    paletteColors: ['#2E7BFF', '#F0047F', '#FF7A00'],
    // The appearance defaults are the Balanced preset, so the panel opens on a
    // state its own chip agrees with.
    ...LOOK_DEFAULTS,
    locks: { composition: false, colors: false, shapes: false, position: false },
    shapes: [],
    width: 1600,
    height: 1000,
  };
  return regenerate(base);
}

/**
 * Recompute palette (unless colours are locked) and shapes from the current
 * seed + params. Deterministic: same seed + params -> same result.
 */
export function regenerate(state: GradientState): GradientState {
  const next: GradientState = { ...state };
  if (!next.locks.colors) {
    const pal = generatePalette(new Rng((next.seed ^ 0x51ed3c) >>> 0), next.colorCount);
    next.paletteId = pal.id;
    next.paletteName = pal.name;
    next.paletteColors = pal.colors.slice();
  }
  next.shapes = generateShapes(next, state.shapes);
  return next;
}

/** New random seed, then regenerate (respecting locks). */
export function randomizeState(state: GradientState): GradientState {
  return regenerate({ ...state, seed: randomSeed() });
}

/** Apply a curated palette: adopt its colours + count, keep the arrangement. */
export function applyCuratedPalette(state: GradientState, palette: Palette): GradientState {
  const next: GradientState = {
    ...state,
    paletteId: palette.id,
    paletteName: palette.name,
    paletteColors: palette.colors.slice(),
    colorCount: palette.colors.length,
  };
  next.shapes = generateShapes(next, state.shapes);
  return next;
}

/** Force a fresh generated brand palette while keeping the arrangement. */
export function regeneratePalette(state: GradientState): GradientState {
  const pal = generatePalette(new Rng(randomSeed()), state.colorCount);
  return applyCuratedPalette(state, pal);
}

/** Change a structural control (colorCount / shapeStyle) and rebuild shapes. */
export function setStructural(
  state: GradientState,
  patch: Partial<Pick<GradientState, 'colorCount' | 'shapeStyle'>>,
): GradientState {
  const next: GradientState = { ...state, ...patch };
  // colorCount also drives palette length when using a generated palette.
  if (patch.colorCount !== undefined && next.paletteId === 'generated' && !next.locks.colors) {
    const pal = generatePalette(new Rng((next.seed ^ 0x51ed3c) >>> 0), next.colorCount);
    next.paletteName = pal.name;
    next.paletteColors = pal.colors.slice();
  }
  next.shapes = generateShapes(next, state.shapes);
  return next;
}

/**
 * Surprise me: a new shape style, a new curated palette, a new seed and a fresh
 * take on the look — all at once. The point is to be shown somewhere you would
 * not have navigated to, so the whole state moves, not just the colours.
 */
export function surpriseMe(state: GradientState): GradientState {
  const rng = new Rng(randomSeed());
  const palette = randomPalette(rng);
  const style = rng.pick(SHAPE_STYLES.filter((s) => s.id !== 'auto')).id;
  return regenerate({
    ...state,
    seed: randomSeed(),
    shapeStyle: style,
    paletteId: palette.id,
    paletteName: palette.name,
    paletteColors: palette.colors.slice(),
    colorCount: palette.colors.length,
    // Keep the look plausible: these ranges are the part of the parameter
    // space that reliably reads as a finished gradient — big masses, enough
    // blur to melt them together.
    blur: rng.range(0.56, 0.82),
    intensity: rng.range(0.92, 1),
    turbulence: rng.range(0.12, 0.42),
    turbulenceScale: rng.range(0.28, 0.52),
    size: rng.range(0.84, 1),
    cluster: rng.range(0.34, 0.58),
  });
}

export function withSeed(state: GradientState, seed: number): GradientState {
  return regenerate({ ...state, seed: seed >>> 0 });
}

// `hint` is the tooltip shown by the composition picker: the tiles are diagrams,
// so the wording explains what the style arranges rather than repeating its name.
export const SHAPE_STYLES: { id: ShapeStyle; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Let the seed choose the arrangement' },
  { id: 'single', label: 'Single', hint: 'One large energy object' },
  { id: 'spectrum', label: 'Spectrum', hint: 'One wide shape carrying the whole gradient' },
  { id: 'stack', label: 'Stack', hint: 'Overlapping pills on a diagonal' },
  { id: 'duo', label: 'Duo', hint: 'Two shapes, two-colour composition' },
  { id: 'orbit', label: 'Orbit', hint: 'A hero shape with small accents' },
  { id: 'scatter', label: 'Scatter', hint: 'Several independent objects' },
];

// Re-export for the palette picker.
export { getPalette };
