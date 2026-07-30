// Converts high-level state into a resolved RenderSpec (output-pixel geometry,
// gradient stops, blur radius, and — when turbulence is on — a noise-displaced
// contour path). The SAME spec drives both the Canvas2D preview and the native
// Figma node builder, so preview == result.
//
// Pipeline per shape:  outline points -> (turbulence displace) -> smooth path.
// Turbulence happens BEFORE blur, giving capsules/ellipses a living, organic
// edge instead of perfect geometry.

import type {
  GradientState,
  RenderSpec,
  ShapeDef,
  ShapeSpec,
  GradientStop,
} from '../shared/types';
import { Noise2D } from './noise';
import {
  ellipsePoints,
  roundedRectPoints,
  organicPoints,
  smoothClosedPath,
  Pt,
} from './outline';

function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
function clamp(v: number, lo: number, hi: number): number { return v < lo ? lo : v > hi ? hi : v; }

const GEOMETRIC = new Set(['capsule', 'ellipse', 'circle', 'roundedRect']);

function stopsFor(shape: ShapeDef, palette: string[]): GradientStop[] {
  const idx = shape.colorIdx.length ? shape.colorIdx : [0];
  const colors = idx.map((i) => palette[((i % palette.length) + palette.length) % palette.length]);
  if (colors.length === 1) return [{ color: colors[0], pos: 0 }, { color: colors[0], pos: 1 }];
  return colors.map((color, i) => ({ color, pos: i / (colors.length - 1) }));
}

export function buildRenderSpec(state: GradientState): RenderSpec {
  const { width, height } = state;
  const minDim = Math.min(width, height);
  // Size range widened ~2x: small neat objects .. large forms near half-frame.
  const sizeScale = lerp(0.42, 1.75, state.size);
  const opacity = lerp(0.72, 1, state.intensity);
  // Cluster controls the radius the shape centres are allowed to spread into.
  const clusterMul = lerp(1.5, 0.1, state.cluster);
  const turb = state.turbulence;
  const freq = lerp(1.0, 7.0, state.turbulenceScale);

  const shapes: ShapeSpec[] = state.shapes.map((s) => {
    const w = s.w * minDim * sizeScale;
    const h = s.h * minDim * sizeScale;
    const cxN = clamp(0.5 + (s.cx - 0.5) * clusterMul, 0.12, 0.88);
    const cyN = clamp(0.5 + (s.cy - 0.5) * clusterMul, 0.12, 0.88);
    const cx = cxN * width;
    const cy = cyN * height;
    const stops = stopsFor(s, state.paletteColors);
    const isGeometric = GEOMETRIC.has(s.kind);

    // Fast path: crisp primitive when geometric and no turbulence.
    if (isGeometric && turb < 0.01) {
      if (s.kind === 'ellipse' || s.kind === 'circle') {
        return { prim: 'ellipse', cx, cy, w, h, rotation: s.rotation, opacity, cornerRadius: 0, stops };
      }
      const radius = s.kind === 'capsule' ? Math.min(w, h) / 2 : Math.min(w, h) * 0.3;
      return { prim: 'rect', cx, cy, w, h, rotation: s.rotation, opacity, cornerRadius: radius, stops };
    }

    // Deformed path: sample the outline, displace by the noise field, smooth.
    let pts = outlineFor(s, w, h);
    if (turb > 0.01) {
      const noise = new Noise2D((s.shapeSeed ^ state.seed) >>> 0);
      const minShape = Math.max(1, Math.min(w, h));
      const amp = turb * turb * 0.5 * minShape;
      pts = pts.map(([x, y]): Pt => {
        const u = (x / minShape) * freq;
        const v = (y / minShape) * freq;
        return [x + noise.fbm(u, v) * amp, y + noise.fbm(u + 31.7, v + 11.3) * amp];
      });
    }

    return {
      prim: 'vector', cx, cy, w, h, rotation: s.rotation, opacity, cornerRadius: 0,
      path: smoothClosedPath(pts), stops,
    };
  });

  return {
    width,
    height,
    background: '#ffffff',
    blurPx: lerp(0.012, 0.1, state.blur) * minDim,
    grain: state.noise,
    shapes,
    name: `Exzoc Gradient · ${state.paletteName}`,
  };
}

function outlineFor(s: ShapeDef, w: number, h: number): Pt[] {
  switch (s.kind) {
    case 'ellipse':
    case 'circle':
      return ellipsePoints(w, h);
    case 'capsule':
      return roundedRectPoints(w, h, Math.min(w, h) / 2);
    case 'roundedRect':
      return roundedRectPoints(w, h, Math.min(w, h) * 0.3);
    default:
      return organicPoints(s.kind, w, h, s.shapeSeed, s.deform);
  }
}
