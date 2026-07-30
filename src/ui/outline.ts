// Outline sampling + smoothing. Every shape is reduced to an ordered ring of
// boundary points so a noise field can displace it, then the ring is smoothed
// into a closed cubic-bezier SVG path (used by both preview and native output).

import { Rng } from './rng';

export type Pt = [number, number];

const RING = 30; // resampled point count per shape

/** Points on an ellipse of size w x h (local coords, origin at top-left). */
export function ellipsePoints(w: number, h: number, n = RING): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([w / 2 + Math.cos(a) * (w / 2), h / 2 + Math.sin(a) * (h / 2)]);
  }
  return pts;
}

/** Ordered outline of a rounded rectangle (capsule when r = h/2), resampled. */
export function roundedRectPoints(w: number, h: number, r: number, n = RING): Pt[] {
  const rr = Math.min(r, w / 2, h / 2);
  const raw: Pt[] = [];
  const K = 6;
  const corners = [
    { cx: w - rr, cy: rr, a0: -Math.PI / 2, a1: 0 },
    { cx: w - rr, cy: h - rr, a0: 0, a1: Math.PI / 2 },
    { cx: rr, cy: h - rr, a0: Math.PI / 2, a1: Math.PI },
    { cx: rr, cy: rr, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    for (let i = 0; i <= K; i++) {
      const a = c.a0 + (c.a1 - c.a0) * (i / K);
      raw.push([c.cx + Math.cos(a) * rr, c.cy + Math.sin(a) * rr]);
    }
  }
  return resampleClosed(raw, n);
}

/** Organic base ring: ellipse points perturbed radially by a per-shape seed. */
export function organicPoints(
  kind: string,
  w: number,
  h: number,
  seed: number,
  deform: number,
  n = RING,
): Pt[] {
  const rng = new Rng(seed);
  const amp = 0.12 + deform * 0.4;
  // Fixed low-frequency radial offsets so the base blob is smooth, not spiky.
  const k = kind === 'bean' ? 3 : kind === 'ribbon' ? 2 : 4;
  const phases = Array.from({ length: k }, () => rng.range(0, Math.PI * 2));
  const weights = Array.from({ length: k }, () => rng.range(0.4, 1));
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let r = 1;
    for (let m = 0; m < k; m++) r += weights[m] * amp * Math.sin((m + 2) * a + phases[m]) / (m + 1);
    if (kind === 'bean') r *= 1 - 0.24 * Math.max(0, Math.cos(a));
    if (kind === 'ribbon') r *= 1 + 0.16 * Math.sin(a * 2);
    pts.push([w / 2 + Math.cos(a) * (w / 2) * r * 0.9, h / 2 + Math.sin(a) * (h / 2) * r * 0.9]);
  }
  return pts;
}

/** Resample a closed polyline to exactly n evenly-spaced points by arc length. */
export function resampleClosed(points: Pt[], n: number): Pt[] {
  const m = points.length;
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < m; i++) {
    const a = points[i];
    const b = points[(i + 1) % m];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(d);
    total += d;
  }
  const out: Pt[] = [];
  const step = total / n;
  let idx = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const target = k * step;
    while (acc + seg[idx] < target && idx < m - 1) {
      acc += seg[idx];
      idx++;
    }
    const a = points[idx];
    const b = points[(idx + 1) % m];
    const t = seg[idx] > 0 ? (target - acc) / seg[idx] : 0;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Smooth closed SVG path through the points (Catmull-Rom -> cubic bezier). */
export function smoothClosedPath(pts: Pt[]): string {
  const n = pts.length;
  if (n < 3) return '';
  const p = (i: number) => pts[((i % n) + n) % n];
  let d = `M ${p(0)[0].toFixed(2)} ${p(0)[1].toFixed(2)} `;
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} `;
  }
  return d + 'Z';
}
