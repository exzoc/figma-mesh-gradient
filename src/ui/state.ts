// Default state + the generation orchestration (deterministic from the seed).

import type { GradientState, ShapeStyle } from '../shared/types';
import { Rng, randomSeed } from './rng';
import { generatePalette, getPalette, Palette } from './palettes';
import { generateShapes } from './shapes';

export function createDefaultState(): GradientState {
  const base: GradientState = {
    seed: 0x51a2f,
    shapeStyle: 'auto',
    colorCount: 3,
    paletteId: 'generated',
    paletteName: 'Trio',
    paletteColors: ['#2E7BFF', '#F0047F', '#FF7A00'],
    blur: 0.55,
    intensity: 0.9,
    turbulence: 0.42,
    turbulenceScale: 0.38,
    noise: 0.28,
    size: 0.6,
    cluster: 0.5,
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

export function withSeed(state: GradientState, seed: number): GradientState {
  return regenerate({ ...state, seed: seed >>> 0 });
}

export const SHAPE_STYLES: { id: ShapeStyle; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'single', label: 'Single' },
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'stack', label: 'Stack' },
  { id: 'duo', label: 'Duo' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'scatter', label: 'Scatter' },
];

// Re-export for the palette picker.
export { getPalette };
