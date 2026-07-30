// Palette engine anchored on the signature pink #F0047F.
//
// Colours are kept vivid (they read as "energy" once blurred) and harmonious.
// We prefer 2-4 colours over busy 6-8 sets, and often go duotone. The generator
// works on a hue-ordered ring of colours so any contiguous arc blends cleanly,
// and the signature pink is biased to appear.

import { Rng } from './rng';

export const SIGNATURE_PINK = '#F0047F';

export interface Palette {
  id: string;
  name: string;
  colors: string[];
}

// Hue-ordered ring of signature colours. Adjacent entries make clean gradients.
// Index 4 is the signature pink.
const RING: { name: string; hex: string }[] = [
  { name: 'lime', hex: '#B6FF00' },
  { name: 'cyan', hex: '#1FC8FF' },
  { name: 'electric blue', hex: '#2E7BFF' },
  { name: 'violet', hex: '#7A3CFF' },
  { name: 'pink', hex: SIGNATURE_PINK }, // 4 — signature
  { name: 'coral', hex: '#FF4D63' },
  { name: 'orange', hex: '#FF7A00' },
  { name: 'peach', hex: '#FFB27A' },
];
const PINK_INDEX = 4;

/** Curated presets for the palette chips (ordered for L->R gradients). */
export const PALETTES: Palette[] = [
  { id: 'signature', name: 'Signature', colors: ['#2E7BFF', SIGNATURE_PINK, '#FF7A00', '#B6FF00'] },
  { id: 'punch', name: 'Punch', colors: [SIGNATURE_PINK, '#FF7A00'] },
  { id: 'neon', name: 'Neon', colors: ['#7A3CFF', SIGNATURE_PINK, '#1FC8FF'] },
  { id: 'sunset', name: 'Sunset', colors: [SIGNATURE_PINK, '#FF4D63', '#FF7A00'] },
  { id: 'electric', name: 'Electric', colors: ['#2E7BFF', SIGNATURE_PINK] },
  { id: 'spectrum', name: 'Spectrum', colors: ['#1FC8FF', '#7A3CFF', SIGNATURE_PINK, '#FF7A00'] },
  { id: 'candy', name: 'Candy', colors: [SIGNATURE_PINK, '#1FC8FF'] },
  { id: 'aurora', name: 'Aurora', colors: ['#7A3CFF', SIGNATURE_PINK, '#FF7A00'] },
];

export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/**
 * Generate a harmonious palette of `count` colours (2..4).
 * Strategy: pick a contiguous arc on the ring, usually one that contains the
 * signature pink, so the result blends cleanly and stays cohesive.
 */
export function generatePalette(rng: Rng, count: number): Palette {
  const n = clampInt(count, 2, 4);

  // 80% of the time, force the signature pink into the arc.
  const includePink = rng.next() < 0.8;

  // Choose an arc [start, start+n) on the ring. Bias start so pink is included.
  let start: number;
  if (includePink) {
    const minStart = Math.max(0, PINK_INDEX - (n - 1));
    const maxStart = Math.min(RING.length - n, PINK_INDEX);
    start = rng.int(minStart, maxStart);
  } else {
    start = rng.int(0, RING.length - n);
  }

  let arc = RING.slice(start, start + n).map((c) => c.hex);

  // Occasionally reverse for warm->cool variety.
  if (rng.bool(0.5)) arc = arc.slice().reverse();

  return { id: 'generated', name: n === 2 ? 'Duo' : n === 3 ? 'Trio' : 'Quad', colors: arc };
}

function clampInt(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}
