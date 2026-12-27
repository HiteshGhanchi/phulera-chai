import { clamp, fbm, hash, vnoise, worley } from './noise';
import { mix, mul, ramp, rgb, set, type Paint } from './bake';
import { GROUND_LAYERS } from './paint';

const P = (...hex: string[]) => hex.map(rgb);

/* ---------- ground for roads, stations and the city: 128 x 128 pixels, repeating ---------- */

const TAR = P('#3b3c46', '#474852', '#53545d', '#5f6068', '#6d6d73');
const asphalt: Paint = (x, y, t) => {
  const n = fbm(x / 32, y / 32, 201, 4, 4), patch = worley(x / 64, y / 64, 202, 2), grit = hash(x, y, 203);
  let c = ramp(TAR, 0.2 + n * 0.6 + (grit > 0.93 ? 0.3 : grit < 0.06 ? -0.25 : 0), x, y, 0.7);
  // squares of newer tar, where somebody dug up the road for a pipe
  if (patch.id > 0.74 && patch.f1 < 0.4) c = mul(c, 0.84);
  if (patch.f2 - patch.f1 < 0.012 && n > 0.42) c = mul(c, 0.6);
  set(t, c); t.h = 0.4 + n * 0.15 + (grit > 0.93 ? 0.2 : 0); t.rough = 0.78 + n * 0.2;
};

const SLAB = P('#a7a196', '#b7b0a3', '#c6beaf', '#d4ccbc', '#e0d9c9');
/** Square footpath slabs, some broken, some replaced with the wrong colour. */
const slabs: Paint = (x, y, t) => {
  const cx = Math.floor(x / 16), cy = Math.floor(y / 16), lx = x % 16, ly = y % 16, id = hash(cx, cy, 211), n = fbm(x / 16, y / 16, 212, 3, 8);
  const edge = !lx || !ly, dot = (lx - 4) % 8 < 2 && (ly - 4) % 8 < 2 && lx > 2 && ly > 2;
  let c = ramp(SLAB, 0.25 + id * 0.35 + (n - 0.5) * 0.6, x, y);
  if (id > 0.9) c = mix(c, rgb('#c08a72'), 0.5);
  if (id < 0.09) c = mix(c, rgb('#8d8f8c'), 0.5);
  if (dot) c = mul(c, 0.93);
  if (edge) c = mul(c, 0.66); else if (lx === 1 || ly === 1) c = mul(c, 1.07);
  if (id > 0.55 && id < 0.63 && Math.abs(lx - ly * 0.7 - 3 + Math.floor(vnoise(x / 3, y / 3, 214) * 4)) < 1) c = mul(c, 0.6);
  set(t, c); t.h = edge ? 0.14 : 0.55 + id * 0.18; t.rough = 0.7 + n * 0.25;
};

/** Red and cream interlocking blocks, laid in a herringbone. Every market street has them. */
const interlock: Paint = (x, y, t) => {
  const gx = Math.floor(x / 8), gy = Math.floor(y / 8), k = (((gx - gy) % 4) + 4) % 4, lx = x % 8, ly = y % 8;
  const flat = k < 2, ox = flat ? gx - k : gx, oy = flat ? gy : gy - (k - 2), id = hash((ox + 16) % 16, (oy + 16) % 16, flat ? 221 : 222), n = fbm(x / 16, y / 16, 223, 3, 8);
  const edge = flat ? !ly || (k === 0 && !lx) : !lx || (k === 2 && !ly);
  let c = ramp(id > 0.68 ? P('#b99e78', '#cdb389', '#dfc79c', '#ead6ae') : P('#8f4a3c', '#a65a48', '#b96b55', '#c97f66'), 0.2 + id * 0.3 + n * 0.45, x, y);
  if (edge) c = mul(c, 0.58);
  set(t, c); t.h = edge ? 0.12 : 0.6 + id * 0.12; t.rough = 0.66 + n * 0.3;
};

/** Grey stones under a railway line. */
const ballast: Paint = (x, y, t) => {
  const w = worley(x / 6.4, y / 6.4, 231, 20);
  const c = ramp(P('#4b463f', '#6a625a', '#867d72', '#a0968a', '#b9b0a2'), 0.12 + w.id * 0.5 + (0.6 - w.f1) * 0.5, x, y);
  set(t, w.f2 - w.f1 < 0.1 ? mul(c, 0.55) : w.id > 0.85 ? mix(c, rgb('#8a5a44'), 0.4) : c); t.h = clamp(0.9 - w.f1); t.rough = 0.9;
};

/** Young crops in rows, with wet earth showing in between. */
const crop: Paint = (x, y, t) => {
  const row = y % 16, n = fbm(x / 16, y / 16, 241, 3, 8), sway = Math.round(Math.sin((x / 128) * Math.PI * 8) * 1), d = Math.abs(row - 7 + sway), leaf = d < 3 + hash(Math.floor(x / 3), Math.floor(y / 16), 242) * 3.4;
  set(t, leaf ? ramp(P('#3f7a3c', '#56974a', '#74b356', '#98cc68', '#bfe084'), 0.3 + n * 0.5 + (hash(x, y, 243) - 0.5) * 0.5 - d * 0.05, x, y) : ramp(P('#6a5438', '#7f6644', '#957a53'), n, x, y));
  t.h = leaf ? 0.7 + n * 0.3 : 0.15; t.rough = leaf ? 0.8 : 0.6;
};

/** The order matters: a place asks for its ground by number. */
export const CITY_LAYERS: Paint[] = [slabs, asphalt, interlock, GROUND_LAYERS[3], GROUND_LAYERS[0]];
export const LAND_LAYERS: Paint[] = [GROUND_LAYERS[0], GROUND_LAYERS[1], asphalt, ballast, crop];
export const STATION_LAYERS: Paint[] = [GROUND_LAYERS[0], GROUND_LAYERS[1], asphalt, ballast, slabs];

/* ---------- walls of tall buildings: grey, and coloured by the building ---------- */

/** Cast concrete with the lines of the boards, holes from the bolts, and streaks of rain. */
export const concrete: Paint = (x, y, t) => {
  const n = fbm(x / 16, y / 16, 251, 4, 4), seam = y % 32 === 0 || x % 64 === 0, bolt = (x % 32 === 8 || x % 32 === 24) && y % 32 === 16, rain = vnoise(x / 2, 0, 252, 32);
  let c = ramp(P('#c9c9c9', '#dadada', '#eaeaea', '#f8f8f8'), 0.25 + n * 0.75, x, y);
  c = mul(c, 1 - Math.max(0, rain - 0.62) * 0.55 * (0.5 + n));
  if (seam) c = mul(c, 0.7); if (bolt) c = mul(c, 0.55);
  set(t, c); t.h = seam || bolt ? 0.2 : 0.55 + n * 0.1; t.rough = 0.92;
};
/** Small bathroom-like tiles that so many Indian flats and offices wear on the outside. */
export const mosaic: Paint = (x, y, t) => {
  const id = hash(Math.floor(x / 4), Math.floor(y / 4), 261), edge = x % 4 === 0 || y % 4 === 0;
  const c = ramp(P('#d2d2d2', '#e2e2e2', '#f0f0f0', '#ffffff'), id, x, y, 0.2);
  set(t, edge ? mul(c, 0.8) : c); t.h = edge ? 0.3 : 0.6; t.rough = edge ? 0.9 : 0.35;
};
/** A glass wall in metal frames. It is almost a mirror, so it shows the painted sky. */
export const curtain: Paint = (x, y, t) => {
  const frame = x % 16 < 1 || y % 32 < 2, id = hash(Math.floor(x / 16), Math.floor(y / 32), 271), blind = id > 0.7 && y % 32 < 4 + id * 18;
  set(t, frame ? [236, 238, 242] : mul(blind ? [205, 208, 204] : [120 + id * 34, 138 + id * 34, 156 + id * 30], 1 - ((x + y) % 16) * 0.004));
  t.h = frame ? 0.9 : 0.4; t.rough = frame ? 0.45 : blind ? 0.4 : 0.07 + id * 0.08; t.metal = frame ? 0.6 : blind ? 0.1 : 0.9;
};
/** The roll-down shutter of a closed shop. */
export const shutter: Paint = (x, y, t) => {
  const l = y % 4, n = fbm(x / 16, y / 16, 281, 4, 4), c = ramp(P('#a8a8a8', '#c4c4c4', '#dcdcdc', '#f2f2f2'), [0.95, 0.65, 0.4, 0.05][l], x, y, 0.15);
  set(t, n > 0.64 ? mix(c, rgb('#8a5230'), 0.55) : c); t.h = [0.9, 0.7, 0.4, 0.1][l]; t.rough = 0.5; t.metal = 0.45;
};
