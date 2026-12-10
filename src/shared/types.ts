// Types shared between the plugin main thread (code.ts) and the UI.
//
// v2 model: the generator follows Shape -> Composition -> Turbulence -> Bloom. A
// composition is a small set of simple shapes (capsule / ellipse / blob / ...)
// with gradient fills, arranged near the centre of the frame, warped by noise,
// then composited through the multi-layer bloom in shared/glow.ts.

export type ShapeKind =
  | 'capsule'
  | 'ellipse'
  | 'circle'
  | 'roundedRect'
  | 'blob'
  | 'ribbon'
  | 'bean'
  | 'orb';

export type ShapeStyle =
  | 'auto'
  | 'single'    // one big energy object
  | 'spectrum'  // one wide shape carrying the whole gradient (reference 1)
  | 'stack'     // several overlapping pills on a diagonal (reference 2)
  | 'duo'       // two shapes, two-colour composition
  | 'orbit'     // one hero shape with small accents
  | 'scatter';  // a few independent objects

/** A shape in normalised composition space (frame = [0,1] x [0,1]). */
export interface ShapeDef {
  kind: ShapeKind;
  cx: number;          // centre x, 0..1
  cy: number;          // centre y, 0..1
  w: number;           // width as fraction of the frame's min dimension
  h: number;           // height as fraction of the frame's min dimension
  rotation: number;    // degrees
  colorIdx: number[];  // indices into the palette; gradient stops along local x
  deform: number;      // 0..1 organic deformation (blob/bean/ribbon)
  shapeSeed: number;   // per-shape seed for path generation
}

export interface Locks {
  composition: boolean; // freeze the whole arrangement (implies shapes+position)
  colors: boolean;      // freeze the palette
  shapes: boolean;      // freeze shape kinds & sizes
  position: boolean;    // freeze positions & rotations
}

export interface GradientState {
  seed: number;
  shapeStyle: ShapeStyle;
  colorCount: number;      // 2..4
  paletteId: string;       // curated brand palette id, or 'generated'
  paletteName: string;
  paletteColors: string[]; // resolved active palette
  blur: number;            // 0..1 glow softness
  intensity: number;       // 0..1 opacity / vividness of shapes
  turbulence: number;      // 0..1 noise displacement of shape contours (pre-blur)
  turbulenceScale: number; // 0..1 noise frequency (coarse <-> fine)
  noise: number;           // legacy film grain; no longer rendered
  rotation?: number;       // 0..1 -> -180..180 deg, whole composition (default .5)
  saturation?: number;     // 0..1 -> 0.3..1.15 colour saturation (default 1)
  size: number;            // 0..1 shape scale (wide range)
  cluster: number;         // 0..1 how tightly shape centres pack toward centre
  background?: 'white' | 'black'; // missing = white (older favourites)
  locks: Locks;
  shapes: ShapeDef[];
  width: number;           // export width px
  height: number;          // export height px
}

// ---------- Resolved render spec (drives BOTH preview and native output) ----------

export interface GradientStop {
  color: string; // sRGB hex
  pos: number;   // 0..1
  alpha?: number; // 0..1, default 1
}

export interface ShapeSpec {
  /** Primitive used to render: rectangle (with cornerRadius), ellipse, or a vector path. */
  prim: 'rect' | 'ellipse' | 'vector';
  cx: number;          // centre x in output px
  cy: number;          // centre y in output px
  w: number;           // px
  h: number;           // px
  rotation: number;    // degrees (clockwise)
  opacity: number;     // 0..1
  cornerRadius: number; // px (rect only)
  path?: string;       // SVG path in local coords [0..w] x [0..h] (vector only)
  stops: GradientStop[];
}

export interface RenderSpec {
  width: number;
  height: number;
  background: string;   // '#ffffff' | '#000000'
  /** Background is part of the image (black): exports keep it instead of going transparent. */
  opaque: boolean;
  blurPx: number;       // gaussian blur radius at output scale
  grain: number;        // 0..1 grain amount
  shapes: ShapeSpec[];
  name: string;
}

// ---------- Messaging ----------

export interface CreateCompositionMessage {
  type: 'create-composition';
  spec: RenderSpec;
}

export interface ExportSvgMessage {
  type: 'export-svg';
  spec: RenderSpec;
}

export type UIToPluginMessage = CreateCompositionMessage | ExportSvgMessage;

export interface SvgResultMessage {
  type: 'svg-result';
  svg: string;
  name: string;
}

export type PluginToUIMessage = SvgResultMessage;
