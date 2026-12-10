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
  for (const stop of s.stops) grad.addColorStop(clamp01(stop.pos), rgba(stop.color, stop.alpha ?? 1));
  return grad;
}

/** Paints one shape in the current transform; no alpha/blend/filter handling. */
function paintShape(ctx: CanvasRenderingContext2D, s: ShapeSpec): void {
  ctx.save();
  ctx.translate(s.cx, s.cy);
  ctx.rotate((s.rotation * Math.PI) / 180);

  if (s.prim === 'vector') {
    // Path is authored in local [0..w] x [0..h]; align the gradient to it.
    ctx.translate(-s.w / 2, -s.h / 2);
    const style = gradientAlong(ctx, s, 0, s.w);
    const path = new Path2D(s.path || '');
    ctx.fillStyle = style; ctx.fill(path);
  } else {
    // Primitives are traced centred at the origin.
    ctx.fillStyle = gradientAlong(ctx, s, -s.w / 2, s.w / 2);
    tracePrimitive(ctx, s);
    ctx.fill();
  }
  ctx.restore();
}

function drawShape(ctx: CanvasRenderingContext2D, s: ShapeSpec): void {
  ctx.save();
  ctx.globalAlpha = s.opacity;
  paintShape(ctx, s);
  ctx.restore();
}

// Scratch canvases are reused across frames: allocating a full-size canvas per
// render was the main source of GC churn while dragging a slider.
const pool: HTMLCanvasElement[] = [];
function scratch(i: number, w: number, h: number): CanvasRenderingContext2D {
  const c = pool[i] || (pool[i] = document.createElement('canvas'));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const ctx = c.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, w, h);
  return ctx;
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
  // A black background is part of the picture, so it survives transparent export.
  const transparent = !!opts.transparent && !spec.opaque;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!transparent) {
    ctx.fillStyle = spec.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  drawBloom(ctx, spec, scale);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Grain on top (not blurred). On an opaque background 'overlay' keeps it
  // invisible on white and visible on colour; on transparent alpha we clip it
  // to the painted gradient with 'source-atop' so it never appears on the
  // empty areas.
  if (spec.grain > 0.01) {
    const tile = getNoiseTile();
    ctx.save();
    ctx.globalAlpha = spec.grain * (transparent ? 0.16 : 0.14);
    ctx.globalCompositeOperation = transparent ? 'source-atop' : 'overlay';
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }
}

/** The original look: all shapes composited through the shared three-layer bloom. */
function drawBloom(ctx: CanvasRenderingContext2D, spec: RenderSpec, scale: number): void {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const base = spec.blurPx * scale;
  // Blur cost grows with pixel count; the bloom is soft enough that running it
  // at half resolution and upscaling is invisible, and 4x cheaper.
  const k = base > 8 ? 0.5 : 1;
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));

  const octx = scratch(0, w, h);
  octx.setTransform(scale * k, 0, 0, scale * k, 0, 0);
  for (const s of spec.shapes) drawShape(octx, s);

  // Composite through a multi-layer bloom (halo + body + core) for natural,
  // luminous glow instead of a single flat Gaussian.
  const gctx = k === 1 ? ctx : scratch(1, w, h);
  for (const layer of GLOW_LAYERS) {
    const r = base * k * layer.blurMul;
    gctx.globalAlpha = layer.opacity;
    gctx.filter = r > 0.4 ? `blur(${r}px)` : 'none';
    gctx.drawImage(octx.canvas, 0, 0);
  }
  gctx.filter = 'none';
  gctx.globalAlpha = 1;
  if (gctx !== ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(gctx.canvas, 0, 0, W, H);
  }
}

function rgba(hex: string, a: number): string {
  if (a >= 1) return hex;
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
