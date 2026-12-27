/** Seeded, tileable noise. Everything the town is painted with starts here, so it loads no image files. */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(x: number, y: number, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
const ease = (t: number) => t * t * (3 - 2 * t);
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => ease(clamp((v - a) / (b - a)));

/** Value noise, 0..1. Repeats every `period` cells when period > 0. */
export function vnoise(x: number, y: number, seed = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi);
  let x0 = xi, x1 = xi + 1, y0 = yi, y1 = yi + 1;
  if (period) { x0 = mod(x0, period); x1 = mod(x1, period); y0 = mod(y0, period); y1 = mod(y1, period); }
  const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed), top = a + (b - a) * u;
  return top + (c + (d - c) * u - top) * v;
}

export function fbm(x: number, y: number, seed = 0, octaves = 4, period = 0) {
  let sum = 0, amp = 0.5, total = 0, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(x * f, y * f, seed + i * 17, period * f);
    total += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / total;
}

/** Cell noise: distance to the nearest and second nearest point, and the nearest cell's own random value. */
export function worley(x: number, y: number, seed = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j;
      const hx = period ? mod(cx, period) : cx, hy = period ? mod(cy, period) : cy;
      const dx = cx + hash(hx, hy, seed) - x, dy = cy + hash(hx, hy, seed + 1) - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; id = hash(hx, hy, seed + 2); } else if (d < f2) f2 = d;
    }
  return { f1, f2, id };
}
