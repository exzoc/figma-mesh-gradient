// Seeded 2D simplex noise + fbm, used to give shape contours a "Turbulent
// Displace" quality before blur. Deterministic per seed so the preview and the
// exported path are identical.

import { Rng } from './rng';

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

const GRAD: [number, number][] = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

export class Noise2D {
  private perm: Uint8Array = new Uint8Array(512);

  constructor(seed: number) {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    // Fisher-Yates shuffle with a seeded RNG.
    const rng = new Rng(seed >>> 0);
    for (let i = 255; i > 0; i--) {
      const j = rng.int(0, i);
      const t = p[i];
      p[i] = p[j];
      p[j] = t;
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  /** Simplex noise in ~[-1, 1]. */
  noise(xin: number, yin: number): number {
    const perm = this.perm;
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const x0 = xin - (i - t);
    const y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;

    const corner = (cx: number, cy: number, gi: number): number => {
      let tt = 0.5 - cx * cx - cy * cy;
      if (tt < 0) return 0;
      const g = GRAD[gi & 7];
      tt *= tt;
      return tt * tt * (g[0] * cx + g[1] * cy);
    };

    const n0 = corner(x0, y0, perm[ii + perm[jj]]);
    const n1 = corner(x1, y1, perm[ii + i1 + perm[jj + j1]]);
    const n2 = corner(x2, y2, perm[ii + 1 + perm[jj + 1]]);
    return 70 * (n0 + n1 + n2);
  }

  /** Fractal Brownian motion (4 octaves), output ~[-1, 1]. */
  fbm(x: number, y: number): number {
    let v = 0;
    let a = 0.5;
    let fx = x;
    let fy = y;
    for (let o = 0; o < 4; o++) {
      v += a * this.noise(fx, fy);
      fx *= 2.03;
      fy *= 2.01;
      a *= 0.5;
    }
    return v;
  }
}
