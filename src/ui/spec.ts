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

  const dark = state.background === 'black';
  const blurPx = lerp(0.012, 0.1, state.blur) * minDim;
  const palette = state.paletteColors.map((c) => saturate(c, lerp(0.3, 1.15, state.saturation ?? 1)));
  // Rotation turns the whole composition about the frame centre.
  const rotDeg = ((state.rotation ?? 0.5) - 0.5) * 360;
  const rc = Math.cos((rotDeg * Math.PI) / 180), rs = Math.sin((rotDeg * Math.PI) / 180);
  const place = (s: ShapeDef): [number, number] => {
    const dx = (clamp(0.5 + (s.cx - 0.5) * clusterMul, 0.12, 0.88) - 0.5) * width;
    const dy = (clamp(0.5 + (s.cy - 0.5) * clusterMul, 0.12, 0.88) - 0.5) * height;
    return [width / 2 + dx * rc - dy * rs, height / 2 + dx * rs + dy * rc];
  };

  const warp = (s: ShapeDef, pts: Pt[], w: number, h: number, gain = 1): Pt[] => {
    if (turb <= 0.01) return pts;
    const noise = new Noise2D((s.shapeSeed ^ state.seed) >>> 0);
    const minShape = Math.max(1, Math.min(w, h));
    const amp = turb * turb * 0.5 * minShape * gain;
    return pts.map(([x, y]): Pt => {
      const u = (x / minShape) * freq;
      const v = (y / minShape) * freq;
      return [x + noise.fbm(u, v) * amp, y + noise.fbm(u + 31.7, v + 11.3) * amp];
    });
  };

  const shapes: ShapeSpec[] = state.shapes.map((s) => {
    const w = s.w * minDim * sizeScale;
    const h = s.h * minDim * sizeScale;
    const [cx, cy] = place(s);
    const rotation = s.rotation + rotDeg;
    const stops = stopsFor(s, palette);
    const isGeometric = GEOMETRIC.has(s.kind);

    // Fast path: crisp primitive when geometric and no turbulence.
    if (isGeometric && turb < 0.01) {
      if (s.kind === 'ellipse' || s.kind === 'circle') {
        return { prim: 'ellipse', cx, cy, w, h, rotation, opacity, cornerRadius: 0, stops };
      }
      const radius = s.kind === 'capsule' ? Math.min(w, h) / 2 : Math.min(w, h) * 0.3;
      return { prim: 'rect', cx, cy, w, h, rotation, opacity, cornerRadius: radius, stops };
    }

    // Deformed path: sample the outline, displace by the noise field, smooth.
    const pts = warp(s, outlineFor(s, w, h), w, h);

    return {
      prim: 'vector', cx, cy, w, h, rotation, opacity, cornerRadius: 0,
      path: smoothClosedPath(pts), stops,
    };
  });

  return {
    width,
    height,
    background: dark ? '#000000' : '#ffffff',
    opaque: dark,
    blurPx,
    grain: 0,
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
    case 'orb':
      return ellipsePoints(w, h, 48);
    default:
      return organicPoints(s.kind, w, h, s.shapeSeed, s.deform);
  }
}

/** Scale saturation about the colour's own luma; k = 1 leaves it untouched. */
function saturate(hex: string, k: number): string {
  if (Math.abs(k - 1) < 0.01) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const o = c.map((v) => Math.round(clamp(y + (v - y) * k, 0, 255)));
  return '#' + ((o[0] << 16) | (o[1] << 8) | o[2]).toString(16).padStart(6, '0');
}
