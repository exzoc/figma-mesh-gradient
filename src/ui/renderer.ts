// Canvas2D preview renderer. Draws the composition to an offscreen buffer, then
// composites it onto the visible canvas through a Gaussian blur (matching
// Figma's layer blur), and finally lays grain on top (unblurred).

import type { RenderSpec, ShapeSpec } from '../shared/types';
import { GLOW_LAYERS } from '../shared/glow';

let noiseTile: HTMLCanvasElement | null = null;

function getNoiseTile(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  noiseTile = c;
  return c;
}

function tracePrimitive(ctx: CanvasRenderingContext2D, s: ShapeSpec): void {
  // Called in a transform where the shape centre is at the origin.
  if (s.prim === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(0, 0, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  // rect (capsule / rounded rectangle)
  roundedRect(ctx, -s.w / 2, -s.h / 2, s.w, s.h, s.cornerRadius);
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function gradientAlong(
  ctx: CanvasRenderingContext2D, s: ShapeSpec, x0: number, x1: number,
): CanvasGradient {
  // Gradient runs along the shape's local x-axis (its length).
  const grad = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const stop of s.stops) grad.addColorStop(clamp01(stop.pos), stop.color);
  return grad;
}

function drawShape(ctx: CanvasRenderingContext2D, s: ShapeSpec): void {
  ctx.save();
  ctx.globalAlpha = s.opacity;
  ctx.translate(s.cx, s.cy);
  ctx.rotate((s.rotation * Math.PI) / 180);

  if (s.prim === 'vector') {
    // Path is authored in local [0..w] x [0..h]; align the gradient to it.
    ctx.translate(-s.w / 2, -s.h / 2);
    ctx.fillStyle = gradientAlong(ctx, s, 0, s.w);
    ctx.fill(new Path2D(s.path || ''));
  } else {
    // Primitives are traced centred at the origin.
    ctx.fillStyle = gradientAlong(ctx, s, -s.w / 2, s.w / 2);
    tracePrimitive(ctx, s);
    ctx.fill();
  }
  ctx.restore();
}

export interface RenderOptions {
  /** Render on transparent alpha (no background fill) — used for PNG export. */
  transparent?: boolean;
}

/**
 * Render `spec` into `canvas`. The canvas backing-store size defines the
 * resolution; the spec is scaled to fit it (aspect ratios match by contract).
 */
export function renderPreview(
  spec: RenderSpec,
  canvas: HTMLCanvasElement,
  opts: RenderOptions = {},
): void {
  const ctx = canvas.getContext('2d')!;
  const scale = canvas.width / spec.width;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!opts.transparent) {
    ctx.fillStyle = spec.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Offscreen composite of all shapes (unblurred), at display resolution.
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const octx = off.getContext('2d')!;
  octx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const s of spec.shapes) drawShape(octx, s);

  // Composite through a multi-layer bloom (halo + body + core) for natural,
  // luminous glow instead of a single flat Gaussian.
  const base = spec.blurPx * scale;
  for (const layer of GLOW_LAYERS) {
    const r = base * layer.blurMul;
    ctx.globalAlpha = layer.opacity;
    ctx.filter = r > 0.4 ? `blur(${r}px)` : 'none';
    ctx.drawImage(off, 0, 0);
  }
  ctx.filter = 'none';
  ctx.globalAlpha = 1;

  // Grain on top (not blurred). On an opaque background 'overlay' keeps it
  // invisible on white and visible on colour; on transparent alpha we clip it
  // to the painted gradient with 'source-atop' so it never appears on the
  // empty areas.
  if (spec.grain > 0.01) {
    const tile = getNoiseTile();
    ctx.save();
    ctx.globalAlpha = spec.grain * (opts.transparent ? 0.16 : 0.14);
    ctx.globalCompositeOperation = opts.transparent ? 'source-atop' : 'overlay';
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
