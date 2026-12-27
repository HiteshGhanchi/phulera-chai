import { clamp, fbm, hash, smooth, vnoise, worley } from './noise';
import { mix, mul, ramp, rgb, set, type Paint, type RGB, type Texel } from './bake';

const P = (...hex: string[]) => hex.map(rgb);

/* ---------- ground layers: 128 x 128 pixels, 4 x 4 tiles, repeating ---------- */

const GRASS = P('#5a9455', '#70a85e', '#86b96a', '#9bc878', '#b2d68c');
const DRY = P('#7f9450', '#98a55a', '#aeb468', '#c2c379', '#d3d08c');
const DIRT = P('#b08a5a', '#c49d69', '#d4b07b', '#e2c18c', '#edd0a0');
const PAVER = P('#8d8f9a', '#a2a4ac', '#b6b6ba', '#c9c7c6', '#d9d5cf');
const MUD = P('#4e4436', '#65573f', '#7c6a4a', '#938058', '#a8966c');

function blades(x: number, y: number, seed: number, cell: number, chance: number) {
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell), n = 128 / cell;
  if (hash(cx % n, cy % n, seed) > chance) return 0;
  const ox = Math.floor(hash(cx, cy, seed + 1) * (cell - 5)), oy = Math.floor(hash(cx, cy, seed + 2) * (cell - 4));
  const lx = (x % cell) - ox, ly = (y % cell) - oy;
  const shape = ['1...1', '.1.1.', '.2.2.', '..3..'];
  return ly >= 0 && ly < 4 && lx >= 0 && lx < 5 ? Number(shape[ly][lx].replace('.', '0')) : 0;
}

const grassLike = (colors: RGB[], seed: number): Paint => (x, y, t) => {
  const n = fbm(x / 32, y / 32, seed, 4, 4);
  let v = 0.18 + n * 0.72;
  t.h = 0.35 + n * 0.3;
  const b = blades(x, y, seed + 5, 8, 0.42), c = blades((x + 4) % 128, (y + 3) % 128, seed + 9, 16, 0.6);
  if (b) { v += b === 3 ? -0.3 : 0.22; t.h += 0.25; }
  if (c) { v += c === 3 ? -0.32 : 0.3; t.h += 0.35; }
  set(t, ramp(colors, v, x, y));
  t.rough = 0.95;
};

const dirt: Paint = (x, y, t) => {
  const n = fbm(x / 32, y / 32, 21, 4, 4), w = worley(x / 8, y / 8, 31, 16);
  let v = 0.32 + n * 0.55;
  t.h = 0.3 + n * 0.25;
  if (w.id > 0.72 && w.f1 < 0.26) { v += w.f1 < 0.15 ? 0.32 : -0.26; t.h += 0.35 * (1 - w.f1 * 3); }
  if (hash(x, y, 4) > 0.975) v -= 0.22;
  set(t, ramp(DIRT, v, x, y));
  t.rough = 0.92;
};

const paver: Paint = (x, y, t) => {
  const row = Math.floor(y / 8), sx = (x + (row % 2) * 8) % 128, col = Math.floor(sx / 16);
  const lx = sx % 16, ly = y % 8, id = hash(col, row, 77);
  const edge = lx === 0 || ly === 0;
  const n = fbm(x / 16, y / 16, 41, 3, 8);
  let c = ramp(PAVER, 0.28 + id * 0.45 + (n - 0.5) * 0.5, x, y);
  if (id > 0.86) c = mix(c, rgb('#c98f74'), 0.45);
  if (edge) c = mul(c, 0.62);
  else if (lx === 1 || ly === 1) c = mul(c, 1.09);
  set(t, c);
  t.h = edge ? 0.12 : 0.55 + id * 0.2 + n * 0.1;
  t.rough = 0.62 + n * 0.3;
};

const mud: Paint = (x, y, t) => {
  const w = worley(x / 16, y / 16, 51, 8), n = fbm(x / 16, y / 16, 52, 4, 8);
  const stone = w.f2 - w.f1 > 0.13 && w.id > 0.35;
  t.h = stone ? 0.55 + (1 - w.f1) * 0.4 : 0.2 + n * 0.2;
  const c = ramp(MUD, stone ? 0.45 + w.id * 0.4 - w.f1 * 0.25 : 0.1 + n * 0.45, x, y);
  set(t, stone && w.id > 0.75 ? mix(c, rgb('#8d9a8c'), 0.5) : c);
  t.rough = stone ? 0.55 : 0.75;
};

/** Order matters: the ground shader reads layer 0..4 by number. */
export const GROUND_LAYERS: Paint[] = [grassLike(GRASS, 11), dirt, paver, mud, grassLike(DRY, 71)];

/* ---------- walls ---------- */

const BRICK = P('#7d3f2e', '#94503a', '#a96047', '#bb7356');
const PLASTER = P('#a79c89', '#bbb09b', '#cdc2ac', '#dcd2bd');

function brick(x: number, y: number, t: Texel, seed: number) {
  const row = Math.floor(y / 5), sx = x + (row % 2) * 5, col = Math.floor(sx / 10);
  const mortar = sx % 10 === 0 || y % 5 === 0, id = hash(col, row, seed + 3);
  set(t, mortar ? rgb('#8f8271') : ramp(BRICK, 0.15 + id * 0.7 + (hash(x, y, seed) - 0.5) * 0.25, x, y));
  t.h = mortar ? 0.05 : 0.2 + id * 0.1;
  t.rough = 0.95;
}

export interface WallStyle {
  paint: string; band: string; line?: string;
  /** 0 = freshly painted, 1 = mostly fallen off. */
  wear: number; seed: number;
  /** Height of the darker lower band, in pixels. */
  dado?: number;
  /** Things that leak rust and rain below them: [x, y, width] in pixels from the top left. */
  drips?: [number, number, number][];
}

/** Two-tone lime-washed wall. Paint sits on plaster, plaster sits on brick, and all three can show. */
export function wall(w: number, h: number, s: WallStyle): Paint {
  const paint = rgb(s.paint), band = rgb(s.band), line = rgb(s.line ?? '#f4e9cf'), dado = s.dado ?? 22;
  const tones = (c: RGB) => [mul(c, 0.8), mul(c, 0.89), mul(c, 0.96), c, mix(c, [255, 255, 255], 0.12)];
  const pt = tones(paint), bt = tones(band), lt = tones(line);
  // Each spot is asked about up to five times (for edges), so remember the answers.
  const W = w + 2, memo = new Float32Array(W * (h + 2)).fill(-9);
  const loss = (x: number, y: number) => { const i = (y + 1) * W + x + 1; return memo[i] > -9 ? memo[i] : (memo[i] = lossAt(x, y)); };
  const lossAt = (x: number, y: number) => {
    const base = fbm(x / 20, y / 14, s.seed, 5);
    const damp = smooth(26, 0, h - y) * 0.2, top = smooth(8, 0, y) * 0.1, side = smooth(8, 0, Math.min(x, w - x)) * 0.1;
    return base + damp + top + side + (s.wear - 1) * 0.42;
  };
  const PAINT_EDGE = 0.46, PLASTER_EDGE = 0.58;
  return (x, y, t) => {
    const l = loss(x, y), fromBottom = h - 1 - y, n = fbm(x / 12, y / 12, s.seed + 40, 3);
    if (l > PLASTER_EDGE) {
      brick(x, y, t, s.seed);
      if (loss(x, y - 1) <= PLASTER_EDGE) { set(t, mul([t.r, t.g, t.b], 0.5)); }
    } else if (l > PAINT_EDGE) {
      set(t, ramp(PLASTER, 0.25 + n * 0.6, x, y));
      t.h = 0.45; t.rough = 0.98;
      if (loss(x, y - 1) <= PAINT_EDGE || loss(x - 1, y) <= PAINT_EDGE) set(t, mul([t.r, t.g, t.b], 0.66));
    } else {
      const set3 = fromBottom < dado ? bt : fromBottom < dado + 2 ? lt : pt;
      set(t, ramp(set3, 0.62 + (n - 0.5) * 0.9, x, y, 0.45));
      t.h = 0.62 + n * 0.04; t.rough = 0.72 + n * 0.15;
      // The lip of a paint flake curls towards the light.
      if (loss(x, y + 1) > PAINT_EDGE || loss(x + 1, y) > PAINT_EDGE) { set(t, mix([t.r, t.g, t.b], [255, 250, 235], 0.42)); t.h = 0.8; }
    }
    for (const [dx, dy, dw] of s.drips ?? []) {
      const down = y - dy;
      if (x >= dx && x < dx + dw && down > 0) {
        const len = 6 + hash(x, dx, s.seed + 9) * 22;
        if (down < len && hash(x, dy, s.seed + 8) > 0.45) set(t, mix([t.r, t.g, t.b], rgb('#5c4a3a'), 0.34 * (1 - down / len)));
      }
    }
    const rain = vnoise(x / 3, 0, s.seed + 60) * smooth(20, 0, y);
    set(t, mix([t.r, t.g, t.b], rgb('#4d4a45'), clamp(rain - 0.35) * 0.55 * (0.4 + s.wear)));
    const moss = smooth(9, 0, fromBottom) * fbm(x / 7, y / 5, s.seed + 70, 3);
    set(t, mix([t.r, t.g, t.b], rgb('#4f6a3c'), clamp(moss - 0.22) * (0.5 + s.wear)));
  };
}

/* ---------- roofs, wood, metal ---------- */

/** Clay tiles. The height drives real displacement, so the roof has a scalloped edge and not a flat one. */
export function clayTiles(color: string, seed: number): Paint {
  const base = rgb(color);
  const tones = [0.6, 0.76, 0.9, 1.03, 1.16].map((k) => mul(base, k));
  return (x, y, t) => {
    const row = Math.floor(y / 11), sx = x + (row % 2) * 5, col = Math.floor(sx / 10);
    const lx = (sx % 10) / 9, ly = (y % 11) / 10, id = hash(col % 25, row % 25, seed);
    const curve = Math.sin(Math.PI * lx);
    t.h = clamp(0.12 + curve * 0.5 + ly * 0.34);
    let c = ramp(tones, 0.08 + curve * 0.42 + ly * 0.2 + (id - 0.35) * 0.55, x, y);
    if (id > 0.9) c = mix(c, rgb('#5c4438'), 0.45);
    if (id < 0.07) c = mix(c, rgb('#e0a27a'), 0.4);
    if (lx === 0) c = mul(c, 0.55);
    if (ly === 0) c = mul(c, 0.5);
    const moss = fbm(x / 22, y / 22, seed + 4, 4);
    if (moss > 0.62) c = mix(c, rgb('#6d7f46'), 0.42);
    set(t, c);
    t.rough = 0.8 - curve * 0.12;
  };
}

export function tinSheet(color: string, rust: number, seed: number): Paint {
  const base = rgb(color), tones = [0.62, 0.8, 0.95, 1.1, 1.28].map((k) => mul(base, k));
  return (x, y, t) => {
    const wave = Math.sin((x / 8) * Math.PI * 2) * 0.5 + 0.5, sheet = Math.floor(x / 32), seam = x % 32 === 0;
    const r = fbm(x / 13, y / 20, seed, 5) + (hash(sheet, 0, seed) - 0.5) * 0.12 + (rust - 1) * 0.35;
    t.h = 0.15 + wave * 0.7;
    if (r > 0.47) {
      set(t, ramp(P('#5e3320', '#7c4527', '#a05c30', '#bd7a42'), clamp((r - 0.47) * 3 + wave * 0.3), x, y));
      t.rough = 0.92; t.metal = 0.15;
    } else {
      set(t, ramp(tones, wave * 0.8 + 0.08, x, y));
      t.rough = 0.42; t.metal = 0.55;
    }
    if (seam) set(t, mul([t.r, t.g, t.b], 0.55));
  };
}

export function roofSlab(color: string, seed: number): Paint {
  const base = mix(rgb(color), rgb('#b9b2a4'), 0.45), tones = [0.72, 0.84, 0.94, 1.04].map((k) => mul(base, k));
  return (x, y, t) => {
    const n = fbm(x / 26, y / 26, seed, 5), crack = worley(x / 38, y / 38, seed + 2);
    let c = ramp(tones, 0.15 + n * 0.8, x, y);
    if (n > 0.6) c = mix(c, rgb('#5f6a58'), 0.4);
    if (crack.f2 - crack.f1 < 0.02) c = mul(c, 0.72);
    set(t, c);
    t.h = 0.5 + n * 0.1; t.rough = n < 0.36 ? 0.3 : 0.9;
  };
}

/** Grey-white painters. Tinted by vertex colour, so one texture serves every wooden or cloth thing. */
export const woodGrain: Paint = (x, y, t) => {
  const plank = Math.floor(y / 8), n = vnoise(x / 11, y / 1.6, 91 + plank, 0), edge = y % 8 === 0;
  const v = 0.72 + n * 0.3 + (hash(plank % 8, 0, 92) - 0.5) * 0.18;
  set(t, edge ? [110, 104, 100] : mul([235, 228, 220], clamp(v, 0, 1.05)));
  t.h = edge ? 0.1 : 0.5 + n * 0.2; t.rough = 0.72;
};
export const plain: Paint = (x, y, t) => {
  const n = fbm(x / 16, y / 16, 93, 4, 4);
  set(t, ramp(P('#d8d8d8', '#e6e6e6', '#f2f2f2', '#ffffff'), 0.2 + n * 0.9, x, y));
  t.h = 0.5 + n * 0.15; t.rough = 0.85;
};
export const metalPlate: Paint = (x, y, t) => {
  const n = fbm(x / 16, y / 16, 94, 4, 4);
  set(t, ramp(P('#c4c4c4', '#dadada', '#ececec', '#ffffff'), n, x, y));
  t.h = 0.5 + n * 0.1; t.rough = 0.36 + n * 0.25; t.metal = 0.7;
};
export const bark: Paint = (x, y, t) => {
  const w = worley(x / 7, y / 20, 95), n = fbm(x / 9, y / 20, 96, 4);
  const groove = w.f2 - w.f1 < 0.16;
  set(t, ramp(P('#3f2c1f', '#5a4130', '#745540', '#8d6d52', '#a48667'), groove ? 0.08 : 0.3 + n * 0.6, x, y));
  t.h = groove ? 0.05 : 0.45 + n * 0.5; t.rough = 0.95;
};
export const floorTiles = (a: string, b: string, size: number, seed: number): Paint => {
  const ca = rgb(a), cb = rgb(b);
  return (x, y, t) => {
    const tx = Math.floor(x / size), ty = Math.floor(y / size), lx = x % size, ly = y % size;
    const id = hash(tx, ty, seed), n = fbm(x / 14, y / 14, seed + 1, 3);
    const base = (tx + ty) % 2 ? ca : cb;
    // Colour changes a little from tile to tile, as real batches of tiles do.
    let c = mul(base, 0.9 + id * 0.14 + (n - 0.5) * 0.14);
    if (id > 0.94) c = mix(c, rgb('#c9b28e'), 0.35);
    if (!lx || !ly) c = mul(c, 0.68); else if (lx === 1 || ly === 1) c = mix(c, [255, 255, 255], 0.14);
    set(t, c);
    t.h = !lx || !ly ? 0.2 : 0.6; t.rough = !lx || !ly ? 0.9 : 0.28 + n * 0.3;
  };
};

/* ---------- cut-out shapes: the alpha channel is the shape ---------- */

/** A clump of leaves. Everything outside the leaves is cut away by the alpha mask. */
export function leaves(colors: string[], seed: number, size = 48, leaf = 4.2): Paint {
  const tones = P(...colors), spots: [number, number, number, number, number][] = [];
  for (let i = 0; i < 95; i++) {
    const a = hash(i, 1, seed) * 6.283, d = Math.sqrt(hash(i, 2, seed)) * (size / 2 - leaf - 1);
    spots.push([size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, hash(i, 3, seed) * 3.14, hash(i, 4, seed), leaf * (0.75 + hash(i, 5, seed) * 0.5)]);
  }
  return (x, y, t) => {
    t.a = 0; t.r = tones[1][0]; t.g = tones[1][1]; t.b = tones[1][2]; t.h = 0;
    for (const [cx, cy, a, tone, len] of spots) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
      if ((u * u) / (len * len) + (v * v) / (len * len * 0.24) < 1) {
        t.a = 1;
        const light = 0.62 - (cy / size) * 0.55 + tone * 0.42 + (v < 0 ? 0.09 : -0.09);
        set(t, tones[clamp(Math.floor(light * tones.length), 0, tones.length - 1)]);
        t.h = 0.3 + tone * 0.6;
      }
    }
    t.rough = 0.72;
  };
}
