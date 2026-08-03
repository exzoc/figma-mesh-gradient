// Look presets: one-click sets of the seven appearance parameters.
//
// The sliders stay available, but most sessions only need "softer" or
// "punchier" — reaching that through seven independent sliders is work the
// plugin can do for the user. Every preset lives inside the range that reliably
// reads as a finished gradient, so none of them can produce a broken look.

import type { GradientState } from '../shared/types';

export type LookKey =
  | 'blur' | 'intensity' | 'size' | 'cluster' | 'turbulence' | 'turbulenceScale' | 'noise';

export type LookValues = Record<LookKey, number>;

export interface LookPreset {
  id: string;
  label: string;
  hint: string;
  values: LookValues;
}

// Every preset sits in the zone the engine actually looks good in: large masses
// (size ≥ .85) melted by generous blur, so colour fills the frame instead of
// floating as a small patch in the middle of a lot of white.
export const LOOK_PRESETS: LookPreset[] = [
  {
    id: 'soft',
    label: 'Soft',
    hint: 'Wide, calm, heavily diffused',
    values: {
      blur: 0.84, intensity: 0.92, size: 1, cluster: 0.56,
      turbulence: 0.14, turbulenceScale: 0.3, noise: 0.16,
    },
  },
  {
    id: 'balanced',
    label: 'Balanced',
    hint: 'The default: readable masses, soft edges',
    values: {
      blur: 0.7, intensity: 1, size: 0.94, cluster: 0.45,
      turbulence: 0.22, turbulenceScale: 0.36, noise: 0.28,
    },
  },
  {
    id: 'punchy',
    label: 'Punchy',
    hint: 'Tighter, brighter, more contrast',
    values: {
      blur: 0.52, intensity: 1, size: 0.86, cluster: 0.34,
      turbulence: 0.46, turbulenceScale: 0.5, noise: 0.2,
    },
  },
  {
    id: 'film',
    label: 'Film',
    hint: 'Grain-forward, printed feel',
    values: {
      blur: 0.74, intensity: 0.98, size: 0.96, cluster: 0.5,
      turbulence: 0.24, turbulenceScale: 0.34, noise: 0.66,
    },
  },
];

/** Slider defaults for double-click reset — the Balanced preset. */
export const LOOK_DEFAULTS: LookValues = LOOK_PRESETS[1].values;

export function getLookPreset(id: string): LookPreset | undefined {
  return LOOK_PRESETS.find((p) => p.id === id);
}

/** Apply a preset's seven values, leaving palette, seed and geometry untouched. */
export function applyLook(state: GradientState, preset: LookPreset): GradientState {
  return { ...state, ...preset.values };
}

const EPS = 0.02;

/** Which preset the current values match, if any — used to highlight the chip. */
export function matchLook(state: GradientState): string | null {
  for (const preset of LOOK_PRESETS) {
    const keys = Object.keys(preset.values) as LookKey[];
    if (keys.every((k) => Math.abs(state[k] - preset.values[k]) <= EPS)) return preset.id;
  }
  return null;
}
