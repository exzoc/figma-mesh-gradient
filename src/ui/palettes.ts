// Palette library.
//
// Curated, not generated. Every entry is a deliberate combination chosen to
// work *in a gradient* — a stricter test than looking good side by side,
// because a gradient renders every intermediate mix too. Two colours from
// opposite sides of the wheel can look fine as swatches and turn to mud halfway
// between; those pairings are absent here on purpose.
//
// The signature magenta family comes first and stays first: it is the most
// recognisable, and it is the house identity.

import { Rng } from './rng';

export const SIGNATURE_PINK = '#F0047F';

export interface Palette {
  id: string;
  name: string;
  /** Group heading shown in the palette library. */
  group: string;
  colors: string[];
}

export const PALETTE_GROUPS = [
  'Signature',
  'Warm',
  'Cool',
  'Vivid',
  'Soft',
  'Refined',
  'Harmony',
];

export const PALETTES: Palette[] = [
  // ---------- Signature: the house magenta ----------
  { id: 'signature', name: 'Signature', group: 'Signature', colors: ['#2E7BFF', SIGNATURE_PINK, '#FF7A00', '#B6FF00'] },
  { id: 'punch', name: 'Punch', group: 'Signature', colors: [SIGNATURE_PINK, '#FF7A00'] },
  { id: 'magenta-neon', name: 'Magenta Neon', group: 'Signature', colors: ['#7A3CFF', SIGNATURE_PINK, '#1FC8FF'] },
  { id: 'magenta-dusk', name: 'Magenta Dusk', group: 'Signature', colors: [SIGNATURE_PINK, '#FF4D63', '#FF7A00'] },
  { id: 'magenta-electric', name: 'Magenta Electric', group: 'Signature', colors: ['#2E7BFF', SIGNATURE_PINK] },
  { id: 'magenta-candy', name: 'Magenta Candy', group: 'Signature', colors: [SIGNATURE_PINK, '#1FC8FF'] },

  // ---------- Warm ----------
  { id: 'sunset', name: 'Sunset', group: 'Warm', colors: ['#FF7A00', '#FF5A5F', '#FFC08A'] },
  { id: 'fire', name: 'Fire', group: 'Warm', colors: ['#D81E34', '#FF6B00', '#FFC300'] },
  { id: 'lime-energy', name: 'Lime Energy', group: 'Warm', colors: ['#C6FF00', '#FFE500', '#FF8A00'] },
  { id: 'terracotta', name: 'Terracotta', group: 'Warm', colors: ['#B84A2E', '#E08A5B', '#F2C79A'] },

  // ---------- Cool ----------
  { id: 'aurora', name: 'Aurora', group: 'Cool', colors: ['#7A3CFF', '#2E7BFF', '#1FC8FF'] },
  { id: 'ocean', name: 'Ocean', group: 'Cool', colors: ['#00E0D5', '#0E9AA7', '#1E5AA8'] },
  { id: 'ice', name: 'Ice', group: 'Cool', colors: ['#38D0FF', '#9BDDFF', '#EAF7FF'] },
  { id: 'deep-sea', name: 'Deep Sea', group: 'Cool', colors: ['#0A1F44', '#12608C', '#27C3C0'] },

  // ---------- Vivid ----------
  { id: 'electric', name: 'Electric', group: 'Vivid', colors: ['#2E7BFF', '#7A3CFF', '#E01E9B'] },
  { id: 'neon', name: 'Neon', group: 'Vivid', colors: ['#B026FF', '#FF00A8', '#00F0FF'] },
  { id: 'candy', name: 'Candy', group: 'Vivid', colors: ['#FF5FA2', '#A66BFF', '#6EC3FF'] },

  // ---------- Soft ----------
  { id: 'pastel', name: 'Pastel', group: 'Soft', colors: ['#C7B5FF', '#FFC9A8', '#A8F0D8'] },
  { id: 'blush', name: 'Blush', group: 'Soft', colors: ['#FFD9E0', '#F7A6C4', '#C98BB9'] },
  { id: 'sage', name: 'Sage', group: 'Soft', colors: ['#DCE8D5', '#A8C3A0', '#6E8F72'] },

  // ---------- Refined ----------
  // Gold as a monochrome ramp. The earlier version paired gold with near-black,
  // which is fine as swatches and turns olive-brown halfway between — exactly the
  // failure this library is supposed to avoid.
  { id: 'luxury', name: 'Luxury', group: 'Refined', colors: ['#7A5A0E', '#C9A227', '#F3E4B8'] },
  { id: 'ink', name: 'Ink', group: 'Refined', colors: ['#0B0B0D', '#4A4A55', '#9A9AA8'] },
  { id: 'mono-magenta', name: 'Mono Magenta', group: 'Refined', colors: ['#8A0246', SIGNATURE_PINK, '#FF8AC4'] },
  { id: 'mono-blue', name: 'Mono Blue', group: 'Refined', colors: ['#0B2E6B', '#2E7BFF', '#A8CBFF'] },

  // ---------- Harmony ----------
  { id: 'analogous-violet', name: 'Violet Analogous', group: 'Harmony', colors: ['#4C2DFF', '#7A3CFF', '#B06BFF'] },
  { id: 'analogous-teal', name: 'Teal Analogous', group: 'Harmony', colors: ['#00C2A8', '#00A3C4', '#0077C2'] },
  { id: 'complementary-pink-lime', name: 'Pink × Lime', group: 'Harmony', colors: [SIGNATURE_PINK, '#B6FF00'] },
  { id: 'complementary-blue-orange', name: 'Blue × Orange', group: 'Harmony', colors: ['#2E7BFF', '#FF7A00'] },
];

export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** A random curated palette — the "Surprise me" pick. */
export function randomPalette(rng: Rng): Palette {
  return rng.pick(PALETTES);
}

// ---------- generator ----------

// Hue-ordered ring. Adjacent entries make clean gradients, so any contiguous
// arc blends without passing through mud.
const RING: string[] = [
  '#B6FF00', // lime
  '#1FC8FF', // cyan
  '#2E7BFF', // electric blue
  '#7A3CFF', // violet
  SIGNATURE_PINK,
  '#FF4D63', // coral
  '#FF7A00', // orange
  '#FFB27A', // peach
];
const PINK_INDEX = 4;

/**
 * Generate a harmonious palette of `count` colours (2..4): a contiguous arc of
 * the ring, so the result blends cleanly and stays cohesive.
 */
export function generatePalette(rng: Rng, count: number): Palette {
  const n = clampInt(count, 2, 4);
  // The house pink is favoured but no longer forced — the library is broader
  // than the brand now.
  const includePink = rng.next() < 0.4;

  let start: number;
  if (includePink) {
    const minStart = Math.max(0, PINK_INDEX - (n - 1));
    const maxStart = Math.min(RING.length - n, PINK_INDEX);
    start = rng.int(minStart, maxStart);
  } else {
    start = rng.int(0, RING.length - n);
  }

  let arc = RING.slice(start, start + n);
  if (rng.bool(0.5)) arc = arc.slice().reverse();

  return {
    id: 'generated',
    name: n === 2 ? 'Duo' : n === 3 ? 'Trio' : 'Quad',
    group: 'Harmony',
    colors: arc,
  };
}

function clampInt(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}
