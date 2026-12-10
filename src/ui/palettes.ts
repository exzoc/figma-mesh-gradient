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
  'Magenta',
  'Magenta Warm',
  'Magenta Cool',
  'Red',
  'Orange',
  'Green',
  'Teal',
  'Blue',
  'Violet',
  'Spectrum',
  'Soft',
  'Mono',
];

const P = SIGNATURE_PINK;

// One row per family in the picker. The first three rows are the house
// magenta: in every one of them magenta holds two of the three stops.
export const PALETTES: Palette[] = [
  // ---------- Magenta: near-monochrome ----------
  { id: 'r-brand', name: 'O! Brand', group: 'Magenta', colors: ['#FF4FB8', P, '#B0036A'] },
  { id: 'mono-magenta', name: 'Mono Magenta', group: 'Magenta', colors: ['#8A0246', P, '#FF8AC4'] },
  { id: 'm-berry', name: 'Berry', group: 'Magenta', colors: ['#FF4FB8', P, '#7A0045'] },
  { id: 'm-hot', name: 'Hot Pink', group: 'Magenta', colors: ['#FF8AC4', P, '#C8036F'] },
  { id: 'm-deep', name: 'Deep Magenta', group: 'Magenta', colors: [P, '#B0036A', '#4A0230'] },
  { id: 'm-neon', name: 'Neon Pink', group: 'Magenta', colors: ['#FF6AD5', P, '#D0036E'] },
  { id: 'm-duo', name: 'Magenta Duo', group: 'Magenta', colors: [P, '#FF5FA8'] },
  { id: 'm-velvet', name: 'Velvet', group: 'Magenta', colors: ['#C8036F', P, '#FF9AD5'] },

  // ---------- Magenta + warm ----------
  { id: 'punch', name: 'Punch', group: 'Magenta Warm', colors: [P, '#FF7A00'] },
  { id: 'magenta-dusk', name: 'Magenta Dusk', group: 'Magenta Warm', colors: [P, '#FF4D63', '#FF7A00'] },
  { id: 'r-magenta', name: 'O! Magenta', group: 'Magenta Warm', colors: ['#FF9A3C', '#FF3D6E', P] },
  { id: 'r-magenta-sun', name: 'Magenta Sun', group: 'Magenta Warm', colors: ['#FF4FB8', P, '#FF7A1B'] },
  { id: 'mw-coral', name: 'Magenta Coral', group: 'Magenta Warm', colors: ['#FF4FB8', P, '#FF4D4D'] },
  { id: 'mw-gold', name: 'Magenta Gold', group: 'Magenta Warm', colors: [P, '#FF3D6E', '#FFB03A'] },
  { id: 'mw-ember', name: 'Magenta Ember', group: 'Magenta Warm', colors: ['#FF8AC4', P, '#E0103A'] },
  { id: 'mw-peach', name: 'Magenta Peach', group: 'Magenta Warm', colors: [P, '#FF5FA8', '#FFB27A'] },

  // ---------- Magenta + cool ----------
  { id: 'magenta-neon', name: 'Magenta Neon', group: 'Magenta Cool', colors: ['#7A3CFF', P, '#1FC8FF'] },
  { id: 'magenta-electric', name: 'Magenta Electric', group: 'Magenta Cool', colors: ['#2E7BFF', P] },
  { id: 'magenta-candy', name: 'Magenta Candy', group: 'Magenta Cool', colors: [P, '#1FC8FF'] },
  { id: 'r-ultraviolet', name: 'Ultraviolet', group: 'Magenta Cool', colors: ['#FF5FC8', '#7A3CFF', P] },
  { id: 'r-ocean-pink', name: 'Ocean Magenta', group: 'Magenta Cool', colors: ['#4FE3FF', '#1E8CFF', P] },
  { id: 'mc-violet', name: 'Magenta Violet', group: 'Magenta Cool', colors: ['#FF4FB8', P, '#7A3CFF'] },
  { id: 'mc-indigo', name: 'Magenta Indigo', group: 'Magenta Cool', colors: [P, '#C8036F', '#2E2BFF'] },
  { id: 'mc-ice', name: 'Magenta Ice', group: 'Magenta Cool', colors: ['#FF4FB8', P, '#7FB2FF'] },

  // ---------- Red & coral ----------
  { id: 'r-coral', name: 'Coral Red', group: 'Red', colors: ['#FF6B6B', '#FF1F3D', '#B0002A'] },
  { id: 'r-ruby', name: 'Ruby', group: 'Red', colors: ['#FF6A4D', '#E0103A', '#8A0533'] },
  { id: 'fire', name: 'Fire', group: 'Red', colors: ['#D81E34', '#FF6B00', '#FFC300'] },
  { id: 'rc-cherry', name: 'Cherry', group: 'Red', colors: ['#FF3D6E', '#D81E34', '#7A0B24'] },
  { id: 'rc-coral', name: 'Coral', group: 'Red', colors: ['#FF8A7A', '#FF4D63', '#E0103A'] },
  { id: 'rc-flame', name: 'Flame', group: 'Red', colors: ['#FF2E4D', '#FF6A1B', '#FFB03A'] },
  { id: 'rc-blood-orange', name: 'Blood Orange', group: 'Red', colors: ['#E0103A', '#FF5A1F', '#FFC08A'] },
  { id: 'rc-rose', name: 'Rose', group: 'Red', colors: ['#FF6B8B', '#E8104F', '#A0103A'] },

  // ---------- Orange & gold ----------
  { id: 'sunset', name: 'Sunset', group: 'Orange', colors: ['#FF7A00', '#FF5A5F', '#FFC08A'] },
  { id: 'r-sunset', name: 'Recap Sunset', group: 'Orange', colors: ['#FFC53A', '#FF7A1B', '#B8255F'] },
  { id: 'r-gold', name: 'Gold', group: 'Orange', colors: ['#FFD36B', '#E8A317', '#A65A00'] },
  { id: 'luxury', name: 'Luxury', group: 'Orange', colors: ['#7A5A0E', '#C9A227', '#F3E4B8'] },
  { id: 'terracotta', name: 'Terracotta', group: 'Orange', colors: ['#B84A2E', '#E08A5B', '#F2C79A'] },
  { id: 'og-amber', name: 'Amber', group: 'Orange', colors: ['#FFB300', '#FF7A00', '#E04A00'] },
  { id: 'og-peach', name: 'Peach', group: 'Orange', colors: ['#FFC08A', '#FF8A5B', '#FF5A5F'] },
  { id: 'og-honey', name: 'Honey', group: 'Orange', colors: ['#FFE08A', '#FFB03A', '#E07A00'] },

  // ---------- Lime & green ----------
  { id: 'lime-energy', name: 'Lime Energy', group: 'Green', colors: ['#C6FF00', '#FFE500', '#FF8A00'] },
  { id: 'r-lime', name: 'Recap Lime', group: 'Green', colors: ['#B8FF3D', '#2EE59D', '#0FA3A3'] },
  { id: 'r-verdict', name: 'Verdict Lime', group: 'Green', colors: ['#D4FF00', '#5CFF7A', '#13B886'] },
  { id: 'lg-mint', name: 'Mint', group: 'Green', colors: ['#B8FFE0', '#2EE59D', '#0FA36B'] },
  { id: 'lg-acid', name: 'Acid', group: 'Green', colors: ['#E8FF3D', '#9BFF2E', '#2EE59D'] },
  { id: 'lg-forest', name: 'Forest', group: 'Green', colors: ['#7CFF8A', '#1FB86A', '#0A5A4A'] },
  { id: 'lg-citrus', name: 'Citrus', group: 'Green', colors: ['#FFE500', '#B6FF00', '#2EE59D'] },
  { id: 'lg-jade', name: 'Jade', group: 'Green', colors: ['#3DFFC2', '#13B886', '#0A6A6A'] },

  // ---------- Teal & cyan ----------
  { id: 'ocean', name: 'Ocean', group: 'Teal', colors: ['#00E0D5', '#0E9AA7', '#1E5AA8'] },
  { id: 'analogous-teal', name: 'Teal Analogous', group: 'Teal', colors: ['#00C2A8', '#00A3C4', '#0077C2'] },
  { id: 'deep-sea', name: 'Deep Sea', group: 'Teal', colors: ['#0A1F44', '#12608C', '#27C3C0'] },
  { id: 'r-aurora', name: 'Recap Aurora', group: 'Teal', colors: ['#3DFFC2', '#1FD8FF', '#8A4DFF'] },
  { id: 'tc-lagoon', name: 'Lagoon', group: 'Teal', colors: ['#7FFFF0', '#00E0D5', '#0E9AA7'] },
  { id: 'tc-glacier', name: 'Glacier', group: 'Teal', colors: ['#E0FBFF', '#4FE3FF', '#14A8D8'] },
  { id: 'tc-reef', name: 'Reef', group: 'Teal', colors: ['#1FC8FF', '#00E0D5', '#2EE59D'] },
  { id: 'tc-abyss', name: 'Abyss', group: 'Teal', colors: ['#27C3C0', '#12608C', '#1A2A6C'] },

  // ---------- Blue ----------
  { id: 'mono-blue', name: 'Mono Blue', group: 'Blue', colors: ['#0B2E6B', '#2E7BFF', '#A8CBFF'] },
  { id: 'r-ocean', name: 'Recap Ocean', group: 'Blue', colors: ['#4FE3FF', '#1E8CFF', '#2A2BB8'] },
  { id: 'r-ice', name: 'Recap Ice', group: 'Blue', colors: ['#CFE8FF', '#8AB8FF', '#5A6BFF'] },
  { id: 'ice', name: 'Ice', group: 'Blue', colors: ['#38D0FF', '#9BDDFF', '#EAF7FF'] },
  { id: 'b-cobalt', name: 'Cobalt', group: 'Blue', colors: ['#5A9BFF', '#2E6BFF', '#1A2BB8'] },
  { id: 'b-sky', name: 'Sky', group: 'Blue', colors: ['#9BDDFF', '#38A8FF', '#2E6BFF'] },
  { id: 'b-electric', name: 'Electric Blue', group: 'Blue', colors: ['#1FD8FF', '#2E7BFF', '#2E2BFF'] },
  { id: 'b-midnight', name: 'Midnight', group: 'Blue', colors: ['#2E7BFF', '#2A2BB8', '#140A5A'] },

  // ---------- Violet ----------
  { id: 'analogous-violet', name: 'Violet Analogous', group: 'Violet', colors: ['#4C2DFF', '#7A3CFF', '#B06BFF'] },
  { id: 'r-amethyst', name: 'Amethyst', group: 'Violet', colors: ['#C9A2FF', '#8A4DFF', '#4A1FB8'] },
  { id: 'aurora', name: 'Aurora', group: 'Violet', colors: ['#7A3CFF', '#2E7BFF', '#1FC8FF'] },
  { id: 'r-plasma', name: 'Plasma', group: 'Violet', colors: ['#FF6AD5', '#C774E8', '#7A3CFF'] },
  { id: 'candy', name: 'Candy', group: 'Violet', colors: ['#FF5FA2', '#A66BFF', '#6EC3FF'] },
  { id: 'electric', name: 'Electric', group: 'Violet', colors: ['#2E7BFF', '#7A3CFF', '#E01E9B'] },
  { id: 'v-iris', name: 'Iris', group: 'Violet', colors: ['#B49BFF', '#7A3CFF', '#4A1FB8'] },
  { id: 'v-indigo', name: 'Indigo', group: 'Violet', colors: ['#8A4DFF', '#4C2DFF', '#1A1E8F'] },

  // ---------- Spectrum: several hues at once ----------
  { id: 'signature', name: 'Signature', group: 'Spectrum', colors: ['#2E7BFF', P, '#FF7A00', '#B6FF00'] },
  { id: 'neon', name: 'Neon', group: 'Spectrum', colors: ['#B026FF', '#FF00A8', '#00F0FF'] },
  { id: 'r-neon', name: 'Recap Neon', group: 'Spectrum', colors: [P, '#2E2BFF', '#1FD8FF'] },
  { id: 'r-spectrum', name: 'Recap Spectrum', group: 'Spectrum', colors: ['#7A1FD8', '#2E6BFF', '#2EE59D'] },
  { id: 'complementary-pink-lime', name: 'Pink × Lime', group: 'Spectrum', colors: [P, '#B6FF00'] },
  { id: 'complementary-blue-orange', name: 'Blue × Orange', group: 'Spectrum', colors: ['#2E7BFF', '#FF7A00'] },
  { id: 'sp-prism', name: 'Prism', group: 'Spectrum', colors: ['#FF7A00', P, '#2E6BFF'] },
  { id: 'sp-rainbow', name: 'Rainbow', group: 'Spectrum', colors: ['#FFC300', P, '#7A3CFF', '#1FC8FF'] },

  // ---------- Soft ----------
  { id: 'pastel', name: 'Pastel', group: 'Soft', colors: ['#C7B5FF', '#FFC9A8', '#A8F0D8'] },
  { id: 'blush', name: 'Blush', group: 'Soft', colors: ['#FFD9E0', '#F7A6C4', '#C98BB9'] },
  { id: 'sage', name: 'Sage', group: 'Soft', colors: ['#DCE8D5', '#A8C3A0', '#6E8F72'] },
  { id: 'sf-cotton', name: 'Cotton', group: 'Soft', colors: ['#FFC9E6', '#D9C2FF', '#B5E3FF'] },
  { id: 'sf-peach', name: 'Soft Peach', group: 'Soft', colors: ['#FFE0CC', '#FFB8A8', '#FF9AC4'] },
  { id: 'sf-mint', name: 'Soft Mint', group: 'Soft', colors: ['#D6FFF0', '#A8F0D8', '#9BDDFF'] },
  { id: 'sf-dawn', name: 'Dawn', group: 'Soft', colors: ['#FFD6E0', '#FFE5B4', '#C9E6FF'] },
  { id: 'sf-lilac', name: 'Lilac', group: 'Soft', colors: ['#EADCFF', '#C7B5FF', '#FFC9E6'] },

  // ---------- Mono ----------
  { id: 'ink', name: 'Ink', group: 'Mono', colors: ['#0B0B0D', '#4A4A55', '#9A9AA8'] },
  { id: 'mo-graphite', name: 'Graphite', group: 'Mono', colors: ['#2A2A33', '#6A6A78', '#C8C8D2'] },
  { id: 'mo-silver', name: 'Silver', group: 'Mono', colors: ['#9DA2AD', '#E2E5EA', '#B3B8C2'] },
  { id: 'mo-noir-pink', name: 'Noir Magenta', group: 'Mono', colors: ['#0B0B0D', '#5A0B3A', P] },
  { id: 'mo-noir-blue', name: 'Noir Blue', group: 'Mono', colors: ['#0B0B0D', '#12306B', '#2E7BFF'] },
];

export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

// How often each library group is drawn by the randomizer. The house magenta
// leads; the quieter groups still turn up, just less often.
const GROUP_WEIGHT: Record<string, number> = {
  Magenta: 3, 'Magenta Warm': 3, 'Magenta Cool': 3, Spectrum: 2,
  Red: 1.2, Orange: 1.2, Green: 1, Teal: 1.2, Blue: 1.2, Violet: 1.5, Soft: 0.6, Mono: 0.4,
};

/** Mean relative luminance — how light a palette reads against its background. */
function lightness(colors: string[]): number {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return colors.reduce((sum, hex) => {
    const n = parseInt(hex.slice(1), 16);
    return sum + 0.2126 * lin(((n >> 16) & 255) / 255) + 0.7152 * lin(((n >> 8) & 255) / 255) + 0.0722 * lin((n & 255) / 255);
  }, 0) / colors.length;
}

/**
 * The randomizer's palette: mostly from the curated library (weighted by
 * group), sometimes a fresh ring arc. Palettes that would vanish into the
 * background — ink or pastels on black, pale sets on white — are skipped. `anyCount` lets
 * Surprise ignore the current colour count.
 */
export function pickPalette(rng: Rng, count: number, dark: boolean, anyCount = false): Palette {
  const fits = PALETTES.filter((p) =>
    (anyCount || p.colors.length === count) &&
    (dark ? p.group !== 'Soft' && lightness(p.colors) >= 0.15 : lightness(p.colors) <= 0.7));
  if (!fits.length || rng.bool(0.3)) return generatePalette(rng, count);
  const total = fits.reduce((s, p) => s + (GROUP_WEIGHT[p.group] ?? 1), 0);
  let r = rng.next() * total;
  for (const p of fits) if ((r -= GROUP_WEIGHT[p.group] ?? 1) <= 0) return p;
  return fits[fits.length - 1];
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
