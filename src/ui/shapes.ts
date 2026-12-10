// Shape vocabulary + composition archetypes.
//
// Produces ShapeDefs in normalised composition space, centred around (0.5,0.5).
// The Cluster control (applied later, in spec.ts) scales how far the centres
// spread from the middle; here we lay out a natural arrangement per archetype.
// Turbulence (also in spec.ts) deforms every contour, so shapes.ts only picks
// clean base forms and where they sit.

import type { GradientState, ShapeDef, ShapeKind, ShapeStyle } from '../shared/types';
import { Rng } from './rng';

const ORGANIC_KINDS: ShapeKind[] = ['blob', 'bean', 'ribbon'];

function splitColors(count: number, nShapes: number): number[][] {
  if (nShapes >= count) return Array.from({ length: nShapes }, (_, i) => [i % count]);
  const groups: number[][] = [];
  const per = count / nShapes;
  for (let i = 0; i < nShapes; i++) {
    const a = Math.round(i * per);
    const b = Math.max(a + 1, Math.round((i + 1) * per));
    const g: number[] = [];
    for (let k = a; k < b && k < count; k++) g.push(k);
    groups.push(g.length ? g : [Math.min(i, count - 1)]);
  }
  return groups;
}

function pillKind(rng: Rng): ShapeKind {
  // Bias toward capsule/ellipse but fold in organic blobs so silhouettes never
  // feel purely geometric.
  return rng.pick(['capsule', 'capsule', 'ellipse', 'blob', 'roundedRect'] as ShapeKind[]);
}

function make(
  kind: ShapeKind, cx: number, cy: number, w: number, h: number,
  rotation: number, colorIdx: number[], rng: Rng,
): ShapeDef {
  const deform = ORGANIC_KINDS.includes(kind) ? rng.range(0.45, 0.7) : 0;
  return { kind, cx, cy, w, h, rotation, colorIdx, deform, shapeSeed: rng.int(1, 1e9) };
}

// Weighted archetype pick for "auto" so the algorithm never feels uniform.
function pickAuto(rng: Rng): Exclude<ShapeStyle, 'auto'> {
  const table: [Exclude<ShapeStyle, 'auto'>, number][] = [
    ['single', 16], ['spectrum', 14], ['stack', 20],
    ['duo', 16], ['orbit', 18], ['scatter', 16],
  ];
  const total = table.reduce((s, t) => s + t[1], 0);
  let r = rng.next() * total;
  for (const [style, w] of table) { if ((r -= w) <= 0) return style; }
  return 'stack';
}

function buildArchetype(style: ShapeStyle, count: number, rng: Rng): ShapeDef[] {
  const resolved = style === 'auto' ? pickAuto(rng) : style;

  switch (resolved) {
    case 'single': {
      // One big energy object using 1-2 colours.
      const kind = rng.pick(['capsule', 'ellipse', 'blob', 'blob'] as ShapeKind[]);
      const w = rng.range(0.5, 0.64);
      const h = w * rng.range(0.62, 0.92);
      // Always two-tone: a single flat colour read as a dull blob. The roll
      // that used to decide it is kept so seeds still lay out the same.
      rng.next();
      const idx = count >= 2 ? [0, 1] : [0];
      return [make(kind, 0.5, 0.5, w, h, rng.range(-16, 16), idx, rng)];
    }

    case 'spectrum': {
      const kind = rng.bool(0.7) ? 'capsule' : 'ellipse';
      const w = rng.range(0.56, 0.66);
      const h = w * rng.range(0.28, 0.36);
      const rot = rng.bool(0.6) ? rng.range(-7, 7) : rng.range(-22, 22);
      return [make(kind, 0.5, 0.5, w, h, rot, Array.from({ length: count }, (_, i) => i), rng)];
    }

    case 'duo': {
      const groups = splitColors(count, 2);
      const angle = rng.range(15, 34) * (rng.bool() ? 1 : -1);
      // Occasionally make one clearly dominant (a hero + partner).
      const heroBig = rng.bool(0.5);
      const a = make(pillKind(rng), 0.5 - 0.1, 0.5 - 0.08,
        rng.range(heroBig ? 0.46 : 0.4, heroBig ? 0.54 : 0.46), rng.range(0.18, 0.24),
        angle, groups[0], rng);
      const b = make(pillKind(rng), 0.5 + 0.11, 0.5 + 0.09,
        rng.range(heroBig ? 0.3 : 0.38, heroBig ? 0.38 : 0.46), rng.range(0.15, 0.2),
        angle + rng.range(-12, 12), groups[1], rng);
      return [a, b];
    }

    case 'stack': {
      const groups = splitColors(count, 3);
      const angle = rng.range(-40, -18);
      const step = rng.range(0.11, 0.16);
      const dx = Math.cos((angle * Math.PI) / 180);
      const dy = Math.sin((angle * Math.PI) / 180);
      const sizes = [
        { w: rng.range(0.46, 0.56), h: rng.range(0.18, 0.23) },
        { w: rng.range(0.4, 0.5), h: rng.range(0.16, 0.2) },
        { w: rng.range(0.34, 0.44), h: rng.range(0.15, 0.18) },
      ];
      const shapes: ShapeDef[] = [];
      for (let i = 0; i < 3; i++) {
        const t = (i - 1) * step;
        shapes.push(make('capsule', 0.5 + dx * t, 0.5 + dy * t,
          sizes[i].w, sizes[i].h, angle + rng.range(-6, 6), groups[i], rng));
      }
      if (rng.bool(0.6)) {
        shapes.push(make('capsule', 0.5 + rng.range(0.12, 0.2), 0.5 - rng.range(0.1, 0.18),
          rng.range(0.16, 0.24), rng.range(0.055, 0.08), angle + rng.range(55, 90), [count - 1], rng));
      }
      return shapes;
    }

    case 'orbit': {
      // Hero + small accents.
      const hero = make(rng.bool(0.5) ? 'blob' : 'ellipse', 0.5, 0.5,
        rng.range(0.4, 0.5), rng.range(0.34, 0.44), rng.range(-15, 15),
        count >= 2 ? [0, 1] : [0], rng);
      const shapes = [hero];
      const accents = rng.int(1, 2);
      for (let i = 0; i < accents; i++) {
        const ang = rng.range(0, Math.PI * 2);
        const r = rng.range(0.2, 0.28);
        // Accents use the tail colours of the palette (the hero already carries
        // the first one or two), so every colour in the set gets used.
        // Accents used to be small enough to survive the blur as visible discs,
        // which read as buttons stuck on the composition rather than as colour.
        shapes.push(make(rng.bool(0.5) ? 'circle' : 'capsule',
          0.5 + Math.cos(ang) * r, 0.5 + Math.sin(ang) * r,
          rng.range(0.2, 0.3), rng.range(0.17, 0.25), rng.range(-30, 30),
          [Math.min(i + 2, count - 1)], rng));
      }
      return shapes;
    }

    case 'scatter':
    default: {
      // Arrange along a shared diagonal axis (reads composed, not chaotic),
      // with a clear hero and coherent rotations.
      const n = Math.max(2, Math.min(4, count));
      const axisDeg = rng.range(-42, -8);
      const axis = (axisDeg * Math.PI) / 180;
      const dx = Math.cos(axis);
      const dy = Math.sin(axis);
      const spread = rng.range(0.16, 0.24);
      const shapes: ShapeDef[] = [];
      for (let i = 0; i < n; i++) {
        const t = (i - (n - 1) / 2) * spread;
        const perp = rng.range(-0.05, 0.05);
        const hero = i === 0;
        const kind = hero
          ? rng.pick(['blob', 'ellipse', 'capsule'] as ShapeKind[])
          : rng.pick(['capsule', 'ellipse', 'circle', 'blob'] as ShapeKind[]);
        const w = hero ? rng.range(0.34, 0.42) : rng.range(0.26, 0.34);
        shapes.push(make(kind,
          0.5 + dx * t - dy * perp, 0.5 + dy * t + dx * perp,
          w, w * rng.range(0.62, 0.92), axisDeg + rng.range(-16, 16), [i % count], rng));
      }
      return shapes;
    }
  }
}

function normalizeKinds(shapes: ShapeDef[]): void {
  for (const s of shapes) if (s.kind === 'circle') s.h = s.w;
}

/** Generate the composition, honouring locks against the previous shapes. */
export function generateShapes(state: GradientState, prev: ShapeDef[]): ShapeDef[] {
  const rng = new Rng(state.seed);
  const fullyLocked = state.locks.composition || (state.locks.shapes && state.locks.position);

  if (fullyLocked && prev.length) {
    return prev.map((s) => ({ ...s, colorIdx: s.colorIdx.slice() }));
  }

  let shapes = buildArchetype(state.shapeStyle, state.colorCount, rng);

  if (prev.length) {
    shapes = shapes.map((s, i) => {
      const p = prev[i];
      if (!p) return s;
      const out = { ...s };
      if (state.locks.position) { out.cx = p.cx; out.cy = p.cy; out.rotation = p.rotation; }
      if (state.locks.shapes) {
        out.kind = p.kind; out.w = p.w; out.h = p.h; out.deform = p.deform; out.shapeSeed = p.shapeSeed;
      }
      return out;
    });
  }

  normalizeKinds(shapes);
  return shapes;
}
