import * as THREE from 'three';
import { clamp } from './noise';

/** Every texture uses the same density, so walls, ground and people share one pixel size. */
export const PX = 32;

export type RGB = [number, number, number];
export interface Texel { r: number; g: number; b: number; a: number; h: number; rough: number; metal: number }
export type Paint = (x: number, y: number, t: Texel) => void;

const known = new Map<string, RGB>();
/** Colours are shared: make a new one with mul or mix, never change one in place. */
export function rgb(hex: string): RGB { let c = known.get(hex); if (!c) known.set(hex, (c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)])); return c; }
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const set = (t: Texel, c: RGB) => { t.r = c[0]; t.g = c[1]; t.b = c[2]; };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);

/** Picks from a short list of colours with ordered dither. This is what makes a texture read as pixel art. */
export function ramp(colors: RGB[], v: number, x: number, y: number, dither = 0.55): RGB {
  const i = clamp(v, 0, 0.9999) * colors.length + BAYER[(x & 3) + (y & 3) * 4] * dither;
  return colors[clamp(Math.floor(i), 0, colors.length - 1)];
}

export interface Baked {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  ormMap: THREE.DataTexture;
  heightMap: THREE.DataTexture;
}

export function sample(w: number, h: number, paint: Paint, wrap: boolean, bump: number) {
  const color = new Uint8Array(w * h * 4), normal = new Uint8Array(w * h * 4), orm = new Uint8Array(w * h * 4);
  const height = new Float32Array(w * h);
  const t: Texel = { r: 0, g: 0, b: 0, a: 1, h: 0.5, rough: 0.9, metal: 0 };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      t.a = 1; t.h = 0.5; t.rough = 0.9; t.metal = 0;
      paint(x, y, t);
      const i = y * w + x, o = i * 4;
      color[o] = clamp(t.r, 0, 255); color[o + 1] = clamp(t.g, 0, 255); color[o + 2] = clamp(t.b, 0, 255);
      color[o + 3] = clamp(t.a) * 255;
      orm[o] = 255; orm[o + 1] = clamp(t.rough) * 255; orm[o + 2] = clamp(t.metal) * 255; orm[o + 3] = 255;
      height[i] = t.h;
    }
  const at = (x: number, y: number) =>
    wrap ? height[((y + h) % h) * w + ((x + w) % w)] : height[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), o = (y * w + x) * 4;
      normal[o] = (-dx * l * 0.5 + 0.5) * 255;
      normal[o + 1] = (dy * l * 0.5 + 0.5) * 255;
      normal[o + 2] = (l * 0.5 + 0.5) * 255;
      normal[o + 3] = 255;
    }
  return { color, normal, orm, height };
}

function flip(src: Uint8Array, w: number, h: number) {
  const out = new Uint8Array(src.length);
  for (let y = 0; y < h; y++) out.set(src.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return out;
}

export function texture(data: Uint8Array, w: number, h: number, srgb: boolean, wrap: boolean, linear = false) {
  const t = new THREE.DataTexture(flip(data, w, h), w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** Runs a painter once and returns the maps a physically based material needs. */
export function bake(w: number, h: number, paint: Paint, { wrap = false, bump = 2 } = {}): Baked {
  const s = sample(w, h, paint, wrap, bump);
  const hm = new Uint8Array(w * h * 4);
  s.height.forEach((v, i) => { hm[i * 4] = hm[i * 4 + 1] = hm[i * 4 + 2] = clamp(v) * 255; hm[i * 4 + 3] = 255; });
  return {
    map: texture(s.color, w, h, true, wrap),
    normalMap: texture(s.normal, w, h, false, wrap),
    ormMap: texture(s.orm, w, h, false, wrap),
    heightMap: texture(hm, w, h, false, wrap, true),
  };
}

export function pbr(b: Baked, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({
    map: b.map, normalMap: b.normalMap, roughnessMap: b.ormMap, metalnessMap: b.ormMap,
    roughness: 1, metalness: 1, ...extra,
  });
}

/** Hand-painted signs and posters: real letters, drawn small so they keep the pixel look. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
