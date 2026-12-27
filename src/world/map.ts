import town from '../../design/town.json';
import { clamp, fbm, lerp, smooth, vnoise } from '../gfx/noise';

export const W = town.width, H = town.height, MARGIN = 12;
export const ROWS = town.rows;
export type Pt = [number, number];
export const tile = (x: number, y: number) => ROWS[y]?.[x] ?? '';

export type RoofKind = 'clay' | 'flat' | 'tin';
export interface Place {
  id: number; name: string; sign: string; signHi?: string;
  x: number; y: number; w: number; h: number; door: Pt;
  roof: string; wall: string; band: string; kind: RoofKind; tall: number; wear: number; awning?: [string, string];
  /** No walls, like a bus stand. */ open?: boolean; /** No windows. */ blind?: boolean; /** Steel and glass, not plaster. */ modern?: boolean;
  /** The sign shines at night. */ lit?: boolean; clothes?: boolean; signW?: number; /** Board, edge, letters, Hindi letters. */ signColors?: string[];
  /** A door that leads to another place, not to a room. */ to?: string;
}
type Row = [number, string, string, string, number, number, number, number, string, string, string, RoofKind, number, number, [string, string]?];
/** Same places, sizes and colours as design/draw_map.py. A test checks them against town.json. */
const TABLE: Row[] = [
  [1, 'Hostel', 'BOYS & GIRLS HOSTEL', 'छात्रावास', 2, 3, 6, 5, '#a8623c', '#f0d49a', '#a8623c', 'clay', 2.2, 0.85],
  [2, 'Polytechnic and canteen', 'GOVT. POLYTECHNIC', 'पॉलिटेक्निक', 13, 3, 8, 5, '#c4383a', '#f5e2b4', '#b5483f', 'clay', 2.3, 0.6],
  [3, 'Sitara Sweets', 'SITARA SWEETS', 'मिठाई · लस्सी', 2, 10, 6, 4, '#2f5a9c', '#f3ecd8', '#3d6bb0', 'flat', 2.1, 0.45],
  [4, 'Pyare Pets', 'PYARE PETS', 'पालतू दोस्त', 13, 10, 4, 4, '#2f7b58', '#d8ecc4', '#3b8c66', 'flat', 2.0, 0.8],
  [5, 'Bazaar', 'BAZAAR', 'किराना · चाय', 18, 10, 5, 4, '#e8a317', '#f8e3a6', '#d98f1c', 'tin', 1.9, 0.75, ['#c4383a', '#fff4dc']],
  // Baba painted this sign himself. The spelling mistake is his, and he is proud of it.
  [6, "Home and Baba's cycle shop", 'CYCEL REPAIRING', 'साइकिल मरम्मत', 2, 20, 7, 5, '#cc6233', '#f6dba4', '#3f8f9c', 'clay', 2.1, 1.0],
  [7, 'Bus stand', 'BUS STAND', 'बस अड्डा', 13, 22, 6, 4, '#6f8290', '#dfe3da', '#5a7f93', 'tin', 2.0, 0.9],
  [8, 'Nirmaan Works', 'NIRMAAN WORKS', undefined as never, 27, 3, 6, 6, '#4f6a94', '#e8edf0', '#5b7eb0', 'flat', 3.3, 0.12],
  [9, "Pillai uncle's house", 'PILLAI NIVAS', undefined as never, 37, 4, 6, 5, '#8d4478', '#f6dccb', '#a85a90', 'clay', 2.2, 0.35],
  [10, "Rocky Fashion", 'ROCKY FASHION', undefined as never, 28, 10, 5, 4, '#e2521a', '#ffe8cc', '#e2521a', 'tin', 1.9, 0.2, ['#e2521a', '#fff4dc']],
  [11, 'Ice cream booth', 'ICE CREAM', undefined as never, 37, 11, 3, 3, '#1f8a94', '#e4f4f4', '#1f8a94', 'flat', 1.9, 0.1],
  [12, 'Government hospital', 'GOVT. HOSPITAL', 'सरकारी अस्पताल', 37, 18, 6, 6, '#9fb8c6', '#fbfaf4', '#69a88f', 'flat', 2.7, 0.55],
];
export const PLACES: Place[] = TABLE.map(([id, name, sign, signHi, x, y, w, h, roof, wall, band, kind, tall, wear, awning]) => ({
  id, name, sign, signHi, x, y, w, h, roof, wall, band, kind, tall, wear, awning, door: [x + Math.floor(w / 2), y + h - 1],
  open: id === 7, blind: id === 11, modern: id === 8 || id === 11, lit: [8, 10, 11, 12].includes(id), clothes: id === 3 || id === 4, signW: ({ 7: 3.4, 11: 2.1 } as Record<number, number>)[id],
  signColors: ({ 6: ['#f7d23e', '#c4383a', '#a3262a', '#1f3a6e'], 8: ['#22304a', '#fff4dc', '#fff4dc'], 10: ['#fff4dc', '#fff4dc', '#c43a10'] } as Record<number, string[]>)[id],
}));
export const place = (id: number) => PLACES.find((p) => p.id === id)!;

export const BANYAN: Pt = [17, 18];
/** Tiles taken by things that aren't on the map drawing: the parked bus, the tea cart, the hand pump. */
export const EXTRA_BLOCKED = new Set(['20,26', '21,26', '22,26', '20,25', '21,25', '22,25', '12,17', '13,17', '33,17', '8,17']);

export function walkable(x: number, y: number, bridge: boolean) {
  const t = tile(x, y);
  return (t === '.' || t === '=' || t === 'D' || (t === '#' && bridge)) && !EXTRA_BLOCKED.has(`${x},${y}`);
}

/** Shortest walk by squares. Used by tap-to-walk and by the tests. */
export function path(from: Pt, to: Pt, free: (x: number, y: number) => boolean): Pt[] | null {
  const key = (p: Pt) => p[0] + p[1] * 1000, back = new Map<number, Pt | null>([[key(from), null]]), todo: Pt[] = [from];
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i];
    if (p[0] === to[0] && p[1] === to[1]) {
      const out: Pt[] = [];
      for (let c: Pt | null = p; c && key(c) !== key(from); c = back.get(key(c)) ?? null) out.push(c);
      return out.reverse();
    }
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const n: Pt = [p[0] + dx, p[1] + dy];
      if (!back.has(key(n)) && free(n[0], n[1])) { back.set(key(n), p); todo.push(n); }
    }
  }
  return null;
}

const rectDist = (x: number, z: number, x0: number, z0: number, x1: number, z1: number) => {
  const dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1);
  return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};
/** Below zero inside the canal or the pond, wobbling a little so the banks look natural. */
export function waterDistance(x: number, z: number) {
  const d = Math.min(rectDist(x, z, 24, -99, 26, 99), rectDist(x, z, 28.4, 20.4, 31.6, 23.6) - 0.35);
  return d > 1.5 ? d : d + (fbm(x * 1.1, z * 1.1, 5, 3) - 0.5) * 0.42;
}
export function groundHeight(x: number, z: number) {
  const road = tile(Math.floor(x), Math.floor(z)) === '=' ? 1 : 0;
  const base = (fbm(x * 0.45, z * 0.45, 8, 3) - 0.5) * 0.16 - road * 0.02;
  const outside = Math.max(0, -x, x - W, -z, z - H);
  const hill = smooth(2, 11, outside) * 0.9 * smooth(1, 5, Math.abs(x - 25) - 1);
  return lerp(base + hill, -1.05, smooth(0.2, -0.75, waterDistance(x, z)));
}
export function onBridge(x: number, z: number) { return x > 23.4 && x < 26.6 && z > 13.9 && z < 16.1; }
export function footHeight(x: number, z: number) {
  return onBridge(x, z) ? 0.12 + Math.sin(((x - 23.4) / 3.2) * Math.PI) * 0.16 : Math.max(groundHeight(x, z), -0.1);
}

/** How much of each ground layer to show: red road earth, green pavers, blue mud, alpha dry grass. */
export function splat(res: number) {
  const w = (W + MARGIN * 2) * res, h = (H + MARGIN * 2) * res;
  const road = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / res - MARGIN, z = j / res - MARGIN;
    const wx = x + (fbm(x * 1.7, z * 1.7, 61, 3) - 0.5) * 0.55, wz = z + (fbm(x * 1.7, z * 1.7, 62, 3) - 0.5) * 0.55;
    const t = tile(Math.floor(wx), Math.floor(wz)), step = tile(Math.floor(wx), Math.floor(wz) - 1) === 'D';
    road[j * w + i] = t === '=' || t === 'D' || t === '#' || step ? 1 : 0;
  }
  const blur = (src: Float32Array) => {
    const out = new Float32Array(src.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let s = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += src[clamp(j + b, 0, h - 1) * w + clamp(i + a, 0, w - 1)];
      out[j * w + i] = s / 9;
    }
    return out;
  };
  const soft = blur(blur(road)), data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / res - MARGIN, z = j / res - MARGIN, r = soft[j * w + i], east = x > 25;
    const mud = smooth(0.42, 0.02, waterDistance(x, z)), worn = smooth(0.54, 0.7, fbm(x * 0.33, z * 0.33, 63, 4)) * 0.9 + vnoise(x * 2, z * 2, 64) * 0.12;
    const left = 1 - mud, o = (j * w + i) * 4;
    data[o] = (east ? 0 : r) * left * 255;
    data[o + 1] = (east ? r : 0) * left * 255;
    data[o + 2] = mud * 255;
    data[o + 3] = clamp(worn * (1 - r) * left) * 255;
  }
  return { data, w, h };
}
