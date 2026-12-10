/// <reference types="@figma/plugin-typings" />
import type {
  UIToPluginMessage,
  RenderSpec,
  ShapeSpec,
  GradientStop,
} from './shared/types';
import { GLOW_LAYERS, FIGMA_BLUR_SCALE } from './shared/glow';

const UI_WIDTH = 900;
// 720 lets the whole panel — palette, composition, look, locks and both
// disclosures — sit above the fold at the default window size.
const UI_HEIGHT = 720;

figma.showUI(__html__, { width: UI_WIDTH, height: UI_HEIGHT, themeColors: true });

figma.ui.onmessage = async (msg: UIToPluginMessage) => {
  try {
    if (msg.type === 'create-composition') {
      const root = buildComposition(msg.spec);
      figma.currentPage.appendChild(root);
      root.x = Math.round(figma.viewport.center.x - msg.spec.width / 2);
      root.y = Math.round(figma.viewport.center.y - msg.spec.height / 2);
      figma.currentPage.selection = [root];
      figma.viewport.scrollAndZoomIntoView([root]);
      figma.notify('Gradient added to canvas');
    } else if (msg.type === 'export-svg') {
      const root = buildComposition(msg.spec);
      figma.currentPage.appendChild(root);
      const svg = await exportSvgString(root);
      root.remove();
      figma.ui.postMessage({ type: 'svg-result', svg, name: msg.spec.name });
      figma.notify('SVG exported');
    }
  } catch (err) {
    figma.notify('Something went wrong. Please try again.', { error: true });
    console.error('[exzoc-mesh]', err);
  }
};

// ---------- composition builder ----------

function buildComposition(spec: RenderSpec): FrameNode {
  const root = figma.createFrame();
  root.name = spec.name;
  root.resize(spec.width, spec.height);
  // Transparent (alpha) background — the gradient can sit on any surface — and
  // no clipping so the soft glow bleeds naturally past the frame bounds.
  root.fills = spec.opaque ? [{ type: 'SOLID', color: hexToRgb(spec.background) }] : [];
  root.clipsContent = spec.opaque;

  // One frame per glow layer (halo / spread / body) — the multi-layer bloom.
  GLOW_LAYERS.forEach((layer, i) => {
    const glow = figma.createFrame();
    glow.name = i === 0 ? 'halo' : i === GLOW_LAYERS.length - 1 ? 'body' : 'spread';
    glow.resize(spec.width, spec.height);
    glow.fills = [];
    glow.clipsContent = false;
    glow.opacity = layer.opacity;
    // Scale to match the on-screen (CSS/Canvas) blur — see FIGMA_BLUR_SCALE.
    const radius = spec.blurPx * layer.blurMul * FIGMA_BLUR_SCALE;
    if (radius > 0.4) {
      glow.effects = [
        { type: 'LAYER_BLUR', radius, visible: true } as unknown as Effect,
      ];
    }
    for (const s of spec.shapes) {
      const node = buildShape(s);
      glow.appendChild(node);
      // Centre using the spec's authored w/h (not the node's own bbox) so a
      // turbulence-warped vector lands exactly where the preview shows it.
      placeNode(node, s.cx, s.cy, s.rotation, s.w, s.h);
      node.opacity = s.opacity;
    }
    root.appendChild(glow);
    placeNode(glow, spec.width / 2, spec.height / 2, 0, spec.width, spec.height);
  });

  return root;
}

function buildShape(s: ShapeSpec): RectangleNode | EllipseNode | VectorNode {
  const fill = gradientPaint(s.stops);
  if (s.prim === 'ellipse') {
    const e = figma.createEllipse();
    e.resize(Math.max(1, s.w), Math.max(1, s.h));
    e.fills = [fill];
    return e;
  }
  if (s.prim === 'rect') {
    const r = figma.createRectangle();
    r.resize(Math.max(1, s.w), Math.max(1, s.h));
    r.cornerRadius = s.cornerRadius;
    r.fills = [fill];
    return r;
  }
  // vector
  const v = figma.createVector();
  v.vectorPaths = [{ windingRule: 'NONZERO', data: s.path || '' }];
  v.fills = [fill];
  return v;
}

function gradientPaint(stops: GradientStop[]): GradientPaint {
  return {
    type: 'GRADIENT_LINEAR',
    // Horizontal left->right across the shape's local bounding box; the shape's
    // own rotation then orients the gradient along its length.
    gradientTransform: [
      [1, 0, 0],
      [0, 1, 0],
    ],
    gradientStops: stops.map((s) => ({
      position: clamp01(s.pos),
      color: { ...hexToRgb(s.color), a: s.alpha ?? 1 },
    })),
  };
}

/** Position a node so the point (w/2, h/2) in its local space sits at (cx, cy),
 *  rotated by `deg` (clockwise). w/h are the spec's authored dimensions. */
function placeNode(node: SceneNode, cx: number, cy: number, deg: number, w: number, h: number): void {
  const rad = (deg * Math.PI) / 180;
  const a = Math.cos(rad);
  const b = Math.sin(rad);
  const c = -Math.sin(rad);
  const d = Math.cos(rad);
  const e = cx - (a * (w / 2) + c * (h / 2));
  const f = cy - (b * (w / 2) + d * (h / 2));
  node.relativeTransform = [
    [a, c, e],
    [b, d, f],
  ];
}

async function exportSvgString(node: SceneNode): Promise<string> {
  // Prefer SVG_STRING when available; fall back to decoding SVG bytes.
  try {
    return await (node as SceneNode & {
      exportAsync: (s: { format: 'SVG_STRING' }) => Promise<string>;
    }).exportAsync({ format: 'SVG_STRING' });
  } catch {
    const bytes = await node.exportAsync({ format: 'SVG' });
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(out));
  }
}

// ---------- helpers ----------

function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const n = parseInt(full, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
