// Appearance parameters and their defaults (the former "Balanced" look).
// Double-click on a slider resets it to the value here.

export type LookKey =
  | 'blur' | 'intensity' | 'size' | 'cluster' | 'turbulence' | 'turbulenceScale'
  | 'rotation' | 'saturation';

export const LOOK_DEFAULTS: Record<LookKey, number> = {
  blur: 0.7, intensity: 1, size: 0.94, cluster: 0.45,
  turbulence: 0.22, turbulenceScale: 0.36,
  rotation: 0.5, saturation: 1,
};
