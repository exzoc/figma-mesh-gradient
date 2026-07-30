// Multi-layer "bloom" glow, shared by the Canvas2D preview and the native Figma
// builder so both produce identical light. Each layer re-draws the same shape
// composite at a different blur radius / opacity: a wide soft halo, the main
// body, and a subtle brighter core. Stacking them reads as luminous energy
// rather than a single flat Gaussian blur.

export interface GlowLayer {
  /** Blur radius multiplier relative to the base blur. */
  blurMul: number;
  /** Layer opacity. */
  opacity: number;
}

export const GLOW_LAYERS: GlowLayer[] = [
  { blurMul: 2.4, opacity: 0.26 }, // halo — soft outer glow (radius kept modest to avoid blur banding)
  { blurMul: 1.3, opacity: 0.72 }, // spread — smooths the mid falloff
  { blurMul: 1.0, opacity: 1.0 },  // body — the luminous mass
];

/**
 * Figma's LAYER_BLUR `radius` reads about 2x weaker than a CSS/Canvas
 * `blur(radius)` of the same value, so native blur radii are scaled by this to
 * match the on-screen preview.
 */
export const FIGMA_BLUR_SCALE = 2;
