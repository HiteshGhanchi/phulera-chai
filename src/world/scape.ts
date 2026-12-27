import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, canvasTexture, pbr, PX, type Paint } from '../gfx/bake';
import { clamp, fbm, hash, rng } from '../gfx/noise';
import { bark, clayTiles, leaves, roofSlab, tinSheet, wall } from '../gfx/paint';
import type { Quality } from '../gfx/pipeline';
import { cutoutMaterial, groundMaterial, makeWater, WATER_Y, windowMaterial, type MapInfo } from '../gfx/shaders';
import type { Dir } from './actor';
import { glowLevel, Kit } from './kit';
import type { Place, Pt } from './map';

export type Draw = Parameters<typeof canvasTexture>[2];
export const FONT = '"Mukta", sans-serif';
/** Things on this layer are too small to matter in the water's mirror image, so it skips them. */
export const NEAR = 1;
export interface Spot { x: number; z: number; s: number; kind: number }
/** A window: middle point, which way it faces (0 = south, 1 = east, -1 = west), size, and a random number. */
export interface Win { x: number; y: number; z: number; face: -1 | 0 | 1; w: number; h: number; id: number }

/** The bare land under a place: size, height, and what the ground is made of. */
export interface Land {
  w: number; h: number; margin: number;
  height: (x: number, z: number) => number;
  /** Amounts of ground layers 1 to 4. Layer 0 fills the rest. */
  splat: (x: number, z: number) => [number, number, number, number];
  layers?: Paint[];
  /** For land that repeats, so a journey never ends. */
  loop?: number;
}
export interface Folk { id: string; at: Pt; dir: Dir }
/** What moving things need to know about you. */
export interface Tick { dt: number; time: number; night: number; player: THREE.Vector3; pose?: { eye: THREE.Vector3; look: THREE.Vector3; fov: number } }

export function cells<T>(list: T[], x: (t: T) => number, z: (t: T) => number) {
  const out = new Map<string, T[]>();
  for (const t of list) { const k = `${Math.floor(x(t) / 9)},${Math.floor(z(t) / 9)}`; out.get(k)?.push(t) ?? out.set(k, [t]); }
  return out.values();
}

/** Everything the places outdoors share: ground, water, buildings, signs, posters, trees, lamps. */
export abstract class Scape {
  group = new THREE.Group();
  decals = new THREE.Group();
  festive = new THREE.Group();
  gate = new THREE.Group();
  water?: ReturnType<typeof makeWater>;
  lamps: THREE.Vector3[] = [];
  glow: THREE.MeshStandardMaterial[] = [];
  info!: MapInfo;
  /** Where you stand when you arrive. */
  start: [number, number, Dir] = [5, 8, 'down'];
  folk: Folk[] = [];
  /** While you serve, nobody strolls through your tapri. */
  serving = false;
  hits(_x: number, _z: number) { return false; }
  protected kit = new Kit();
  protected windows: Win[] = [];

  /** The view for a title card: where the camera stands and what it looks at. */
  vista: { eye: [number, number, number]; look: [number, number, number]; fov: number } = { eye: [20, 6, 26], look: [20, 2, 8], fov: 34 };
  /** A lower, wider camera, for places with tall buildings: how far back, how high, and how high to look. */
  lens?: (x: number, z: number) => [number, number, number];
  protected quality: Quality = 'mid';

  constructor(public id: string, public name: string, public land: Land, public places: Place[]) {}

  abstract tile(x: number, y: number): string;
  abstract walkable(x: number, y: number, bridge: boolean): boolean;
  foot(x: number, z: number) { return this.land.height(x, z); }
  /** Moves what moves. A place may also take over the camera by filling `pose`. */
  update(_t: Tick) {}
  protected extras(_p: Place, _x0: number, _x1: number, _z0: number, _z1: number, _doorX: number) {}
  protected posters(_p: Place, _m: Record<'film' | 'chai' | 'notice', THREE.Material>, _put: (m: THREE.Material, x: number, y: number, rot: number) => void) {}

  protected finish() {
    this.windowMesh();
    this.kit.flush(this.group);
    this.group.add(this.decals, this.festive, this.gate);
    this.decals.traverse((o) => o.layers.set(NEAR));
  }

  /* ---------- ground and water ---------- */

  protected ground(per: number, res = 8, nx = 8, nz = 6) {
    const { w: W, h: H, margin: M, height, splat } = this.land, w = W + M * 2, h = H + M * 2, iw = w * res, ih = h * res;
    const data = new Uint8Array(iw * ih * 4), high = new Uint16Array(iw * ih);
    for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) {
      const s = splat(i / res - M, j / res - M), o = j * iw + i;
      for (let c = 0; c < 4; c++) data[o * 4 + c] = clamp(s[c]) * 255;
      high[o] = THREE.DataUtils.toHalfFloat(height((i + 0.5) / res - M, (j + 0.5) / res - M));
    }
    this.info = this.mapTextures(data, high, iw, ih, M, w, h);
    this.blocks(per, nx, nz, w, h, M);
  }
  protected mapTextures(data: Uint8Array, high: Uint16Array, iw: number, ih: number, M: number, w: number, h: number): MapInfo {
    const t = new THREE.DataTexture(data, iw, ih, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const ht = new THREE.DataTexture(high, iw, ih, THREE.RedFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
    return { splat: t, height: ht, origin: new THREE.Vector2(-M, -M), size: new THREE.Vector2(w, h) };
  }
  protected blocks(per: number, nx: number, nz: number, w: number, h: number, M: number) {
    const mat = groundMaterial(this.info, this.land.layers, this.land.loop), cw = w / nx, ch = h / nz, e = 0.05, height = this.land.height;
    // Built in blocks, so blocks outside the view cost nothing.
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const g = new THREE.PlaneGeometry(cw, ch, Math.round(cw * per), Math.round(ch * per)).rotateX(-Math.PI / 2).translate(-M + cw * (a + 0.5), 0, -M + ch * (b + 0.5));
      const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
      // Displacement: the height map moves the real mesh, so banks, ruts and hills have true shape and shadow.
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, height(x, z));
        v.set(height(x - e, z) - height(x + e, z), e * 2, height(x, z - e) - height(x, z + e)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.group.add(m);
    }
  }
  /** Water lies flat, in one or more rectangles: x0, z0, x1, z1. */
  protected waterSurface(rects: [number, number, number, number][], res: number, every: number) {
    const g = rects.map(([x0, z0, x1, z1]) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).translate((x0 + x1) / 2, -(z0 + z1) / 2, 0));
    this.water = makeWater(this.info, mergeGeometries(g), res, every);
    this.water.rotation.x = -Math.PI / 2; this.water.position.y = WATER_Y; this.water.renderOrder = 5;
    this.group.add(this.water);
  }

  /* ---------- buildings ---------- */

  protected wallMesh(w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry: number) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
    this.group.add(m); m.updateMatrixWorld();
    return m;
  }

  protected building(p: Place) {
    const k = this.kit, inset = 0.12, x0 = p.x + inset, x1 = p.x + p.w - inset, z1 = p.y + p.h - 0.1, z0 = p.y + 0.35;
    const w = x1 - x0, d = z1 - z0, T = p.tall, doorX = p.door[0] + 0.5;
    const open = !!p.open;

    // windows: every free column, and a second floor if the wall is tall
    const wins: Win[] = [];
    if (!p.blind && !open) for (let i = 0; i < p.w; i++) {
      const cx = p.x + i + 0.5;
      if (Math.abs(cx - doorX) < 0.9 || (p.w > 5 && (i % 2 === 0) !== (p.w % 2 === 1 || !!p.modern))) { if (!(p.modern && T > 3)) continue; }
      for (const y of T > 3 ? [1.05, 2.45] : [T > 2.5 ? 1.35 : 1.12]) {
        if (y < 1.5 && Math.abs(cx - doorX) < 0.9) continue;
        if (T > 3 && y < 2 && i % 2) continue;
        wins.push({ x: cx, y, z: z1, face: 0, w: 0.86, h: 0.8, id: hash(p.id, i, y * 10) });
      }
    }
    for (const face of [-1, 1] as const) if (!open && !p.blind) for (let i = 1; i < d - 0.8; i += 2)
      wins.push({ x: face < 0 ? x0 : x1, y: 1.15, z: z0 + i + 0.4, face, w: 0.7, h: 0.75, id: hash(p.id, i, 50 + face) });
    this.windows.push(...wins);

    // walls, painted for this building only
    const drips = (list: Win[], toU: (v: Win) => number) => list.map((v): [number, number, number] => [Math.round((toU(v) - v.w / 2) * PX), Math.round((T - v.y + v.h / 2) * PX), Math.round(v.w * PX)]);
    const style = { paint: p.wall, band: p.band, wear: p.wear };
    const wallMat = (len: number, seed: number, dr: [number, number, number][]) => {
      const pw = Math.round(len * PX), ph = Math.round(T * PX);
      return pbr(bake(pw, ph, wall(pw, ph, { ...style, seed, drips: dr }), { bump: 1.8 }));
    };
    let front: THREE.Mesh | null = null;
    if (!open) {
      front = this.wallMesh(w, T, wallMat(w, p.id * 31, drips(wins.filter((v) => v.face === 0), (v) => v.x - x0)), (x0 + x1) / 2, 0, z1, 0);
      const side = wallMat(d, p.id * 31 + 7, []);
      this.wallMesh(d, T, side, x1, 0, (z0 + z1) / 2, Math.PI / 2);
      this.wallMesh(d, T, side, x0, 0, (z0 + z1) / 2, -Math.PI / 2);
      this.wallMesh(w, T, side, (x0 + x1) / 2, 0, z0, Math.PI);
    }

    // plinth, door, step
    if (!open) {
      k.box('plain', '#8b8378', w + 0.16, 0.14, d + 0.16, (x0 + x1) / 2, 0, (z0 + z1) / 2);
      this.door(p, doorX, z1);
      wins.forEach((v) => this.windowTrim(p, v));
    }
    this.roof(p, x0, x1, z0, z1);
    this.sign(p, (x0 + x1) / 2, z1, w);
    if (p.awning) this.awning(p, x0, x1, z1);
    if (front) this.wallDecals(p, front, x0, x1, z1);
    this.extras(p, x0, x1, z0, z1, doorX);
  }

  protected door(p: Place, x: number, z: number) {
    const k = this.kit, modern = !!p.modern, wood = modern ? '#7fb2c4' : ['#6d4127', '#2f6b6f', '#7a3b2c', '#3d5c86'][p.id % 4];
    k.box('plain', '#efe3c8', 0.98, 1.5, 0.08, x, 0.1, z + 0.02);
    k.box(modern ? 'metal' : 'wood', wood, 0.38, 1.36, 0.06, x - 0.2, 0.12, z + 0.05);
    k.box(modern ? 'metal' : 'wood', wood, 0.38, 1.36, 0.06, x + 0.2, 0.12, z + 0.05);
    if (!modern) for (const s of [-0.2, 0.2]) for (const y of [0.28, 0.86]) k.box('wood', '#3f271b', 0.24, 0.4, 0.02, x + s, y, z + 0.085);
    k.box('metal', '#e8a317', 0.05, 0.14, 0.05, x + 0.05, 0.72, z + 0.1);
    k.box('plain', '#a59b8c', 1.16, 0.1, 0.42, x, 0, z + 0.22);
    k.box('plain', ['#a3262a', '#2f6b4f', '#8c5a3c'][p.id % 3], 0.7, 0.03, 0.3, x, 0.1, z + 0.24);
  }

  protected windowTrim(p: Place, v: Win) {
    const k = this.kit, c = p.modern ? '#dfe5ea' : '#fff3d6', s = v.face, out = 0.05;
    const part = (color: string, len: number, h: number, dep: number, along: number, y: number, o: number) =>
      s === 0 ? k.box('plain', color, len, h, dep, v.x + along, y, v.z + o) : k.box('plain', color, dep, h, len, v.x + s * o, y, v.z + along);
    const top = v.y + v.h / 2, bot = v.y - v.h / 2;
    part(c, v.w + 0.14, 0.07, 0.1, 0, top, out); part(c, 0.07, v.h, 0.1, -v.w / 2 - 0.035, bot, out); part(c, 0.07, v.h, 0.1, v.w / 2 + 0.035, bot, out);
    part('#cdbf9f', v.w + 0.24, 0.07, 0.2, 0, bot - 0.07, 0.08);
    if (p.modern) part(c, 0.05, v.h, 0.05, 0, bot, 0.03);
    else {
      for (let i = 1; i < 5; i++) part('#4a3f48', 0.025, v.h, 0.025, -v.w / 2 + (v.w * i) / 5, bot, 0.05);
      part('#4a3f48', v.w, 0.03, 0.03, 0, v.y, 0.05);
      // the concrete sunshade over the window
      part(p.band, v.w + 0.4, 0.07, 0.36, 0, top + 0.1, 0.18);
    }
  }

  protected roof(p: Place, x0: number, x1: number, z0: number, z1: number) {
    const k = this.kit, T = p.tall, mx = (x0 + x1) / 2, w = x1 - x0, d = z1 - z0;
    if (p.kind === 'flat') {
      const slab = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pbr(bake(Math.round(w * PX), Math.round(d * PX), roofSlab(p.roof, p.id))));
      slab.position.set(mx, T + 0.02, (z0 + z1) / 2); slab.receiveShadow = slab.castShadow = true;
      this.group.add(slab);
      const t = 0.16, h = 0.34, c = p.roof;
      k.box('plain', c, w + 0.24, h, t, mx, T - 0.04, z1 + 0.02); k.box('plain', c, w + 0.24, h, t, mx, T - 0.04, z0);
      k.box('plain', c, t, h, d, x0 - 0.02, T - 0.04, (z0 + z1) / 2); k.box('plain', c, t, h, d, x1 + 0.02, T - 0.04, (z0 + z1) / 2);
      k.box('plain', '#f4e9cf', w + 0.3, 0.06, 0.22, mx, T + 0.3, z1 + 0.02);
      if (!p.blind) this.roofThings(p, x0, x1, z0, z1);
      return;
    }
    // sloped roof: ridge along x, one long slope towards the camera
    const over = 0.38, rise = p.kind === 'clay' ? 1.25 : 0.62, back = p.kind === 'clay' ? d * 0.42 : 0.1;
    const zr = z0 + back, zf = z1 + over, yf = T - 0.1, yr = T + rise, len = Math.hypot(zf - zr, yr - yf), lw = w + over * 2;
    const pw = Math.round(lw * PX), ph = Math.round(len * PX);
    const tex = bake(pw, ph, p.kind === 'clay' ? clayTiles(p.roof, p.id) : tinSheet(p.roof, p.wear, p.id), { bump: 2.4 });
    const mat = pbr(tex, { displacementMap: tex.heightMap, displacementScale: p.kind === 'clay' ? 0.13 : 0.08, side: THREE.DoubleSide });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(lw, len, Math.round(lw * 14), Math.round(len * 10)), mat);
    front.position.set(mx, (yf + yr) / 2, (zf + zr) / 2);
    front.rotation.x = -Math.PI / 2 + Math.atan2(yr - yf, zf - zr);
    front.castShadow = front.receiveShadow = true;
    this.group.add(front);
    if (p.kind === 'clay') {
      const bl = Math.hypot(zr - z0 + over, yr - yf), rear = new THREE.Mesh(new THREE.PlaneGeometry(lw, bl), pbr(tex, { side: THREE.DoubleSide }));
      rear.position.set(mx, (yf + yr) / 2, (zr + z0 - over) / 2);
      rear.rotation.x = -Math.PI / 2 - Math.atan2(yr - yf, zr - z0 + over); rear.castShadow = true;
      this.group.add(rear);
      for (let i = 0; i < lw / 0.3; i++) k.cyl('plain', hash(i, p.id) > 0.5 ? '#a4553a' : '#8d4730', 0.09, 0.075, 0.32, x0 - over + 0.15 + i * 0.3, yr - 0.1, zr, 7, 0, Math.PI / 2);
    }
    // gable ends and the beam under the eaves
    const gable = new THREE.BufferGeometry();
    const tri = (x: number, flip: boolean) => { const a = [x, T - 0.02, z0], b = [x, T - 0.02, z1], c = [x, yr - 0.08, zr]; return flip ? [...a, ...b, ...c] : [...b, ...a, ...c]; };
    gable.setAttribute('position', new THREE.Float32BufferAttribute([...tri(x0, true), ...tri(x1, false)], 3));
    gable.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 1, 1, 0, 0, 2, 0, 1, 1], 2));
    gable.computeVertexNormals();
    k.add('plain', gable, p.wall);
    k.box('wood', '#5b3a26', lw, 0.1, 0.08, mx, yf - 0.06, zf - 0.06);
    for (let i = 0; i <= w; i++) k.box('wood', '#6e4830', 0.08, 0.08, 0.42, x0 + i, T - 0.12, z1 + 0.16);
  }

  protected roofThings(p: Place, x0: number, x1: number, z0: number, z1: number) {
    const k = this.kit, T = p.tall + 0.02;
    k.cyl('plain', '#26262e', 0.42, 0.42, 0.7, x1 - 0.8, T + 0.16, z0 + 0.8, 14); k.cyl('plain', '#33333d', 0.42, 0.16, 0.16, x1 - 0.8, T + 0.86, z0 + 0.8, 14);
    k.box('plain', '#9a8f80', 0.9, 0.16, 0.9, x1 - 0.8, T, z0 + 0.8);
    k.cyl('plain', '#c4c9cf', 0.04, 0.34, 0.12, x0 + 0.7, T + 0.4, z0 + 0.8, 12, 0.9); k.cyl('metal', '#8f959e', 0.03, 0.03, 0.4, x0 + 0.7, T, z0 + 0.8, 5);
    // iron rods left for "one more floor, some day"
    for (const [a, b] of [[x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]]) for (let i = 0; i < 4; i++) k.cyl('metal', '#8a4b2c', 0.014, 0.014, 0.5, a + (i % 2) * 0.09 - 0.05, T + 0.2, b + (i > 1 ? 0.09 : 0) - 0.1, 4);
    if (p.clothes) {
      const cloth = ['#d9485f', '#f0c04a', '#3f8fb8', '#f4efe2', '#6aa86a'];
      k.bar('plain', '#3a3438', [x0 + 0.6, T + 1, z1 - 1], [x1 - 1.3, T + 1, z1 - 1], 0.02);
      for (const x of [x0 + 0.6, x1 - 1.3]) k.cyl('wood', '#80583a', 0.03, 0.03, 1, x, T, z1 - 1, 5);
      for (let i = 0; i * 0.42 < x1 - x0 - 2.3; i++) k.box('plain', cloth[(i + p.id) % 5], 0.34, 0.5 + hash(i, 4) * 0.2, 0.02, x0 + 0.85 + i * 0.42, T + 0.36, z1 - 1, 0, 0.05 - hash(i, 5) * 0.1);
    }
    if (p.modern) for (let i = 0; i < 3; i++) k.box('metal', '#c8ced6', 0.8, 0.4, 0.5, x0 + 1.8 + i * 1.1, T, z0 + 1.6);
  }

  protected sign(p: Place, x: number, z: number, w: number) {
    const bw = p.signW ?? Math.min(w * 0.86, 4.3), bh = p.signHi ? 0.66 : 0.52, R = 56, own = p.signColors;
    const t = canvasTexture(Math.round(bw * R), Math.round(bh * R), (g, cw, ch) => {
      g.fillStyle = own?.[0] ?? p.roof; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = own?.[1] ?? '#fff4dc'; g.lineWidth = 2; g.strokeRect(2.5, 2.5, cw - 5, ch - 5);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const fit = (s: string, y: number, size: number, fill: string, max = cw - 14) => { g.font = `700 ${size}px ${FONT}`; while (g.measureText(s).width > max && size > 7) g.font = `700 ${--size}px ${FONT}`; g.fillStyle = '#0005'; g.fillText(s, cw / 2 + 1, y + 1); g.fillStyle = fill; g.fillText(s, cw / 2, y); };
      const ink = own?.[2] ?? '#fff4dc';
      if (p.signHi) { fit(p.sign, ch * 0.33, 16, ink); fit(p.signHi, ch * 0.74, 13, own?.[3] ?? '#ffe08a'); } else fit(p.sign, ch * 0.54, 20, ink);
    });
    const y = p.kind === 'flat' ? p.tall + 0.08 : p.tall - 0.34, off = p.kind === 'flat' ? 0.14 : p.awning ? 0.62 : 0.46;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0 }));
    m.position.set(x, y + bh / 2, z + off + 0.035); m.rotation.x = -0.12; m.receiveShadow = true;
    if (p.lit) this.glow.push(m.material);
    this.group.add(m);
    this.kit.box('wood', '#5b3a26', bw + 0.1, bh + 0.1, 0.05, x, y - 0.05, z + off, 0, -0.12);
  }

  protected awning(p: Place, x0: number, x1: number, z: number) {
    const [a, b] = p.awning!, w = x1 - x0 + 0.3;
    const cloth = canvasTexture(Math.round(w * PX), 40, (g, cw, ch) => {
      for (let i = 0; i * 14 < cw; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 14, 0, 14, ch - 7); g.beginPath(); g.arc(i * 14 + 7, ch - 8, 7, 0, 7); g.fill(); }
      g.fillStyle = '#0002'; for (let i = 0; i < 160; i++) g.fillRect(hash(i, 1) * cw, hash(i, 2) * ch, 2, 1);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.05, 24, 1), new THREE.MeshStandardMaterial({ map: cloth, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 }));
    m.position.set((x0 + x1) / 2, 1.38, z + 0.48); m.rotation.x = -1.0; m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    for (const x of [x0, x1]) this.kit.cyl('metal', '#7b7f88', 0.025, 0.025, 1.15, x, 0, z + 0.86, 6);
  }


  /* ---------- projected decals ---------- */

  protected poster(draw: Draw, w = 40, h = 52) {
    return new THREE.MeshStandardMaterial({ map: canvasTexture(w, h, draw), alphaTest: 0.35, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false });
  }
  protected wallDecals(p: Place, front: THREE.Mesh, x0: number, x1: number, z: number) {
    const r = rng(p.id * 97), torn = (g: CanvasRenderingContext2D, w: number, h: number, seed: number) => {
      const d = g.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
        if (fbm(x / 9, y / 9, seed, 4) + (edge < 3 ? 0.12 : 0) > 0.62) d.data[(y * w + x) * 4 + 3] = 0;
      }
      g.putImageData(d, 0, 0);
    };
    const film = this.poster((g, w, h) => { g.fillStyle = ['#e8b23a', '#5aa9a0', '#d9695a'][p.id % 3]; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1f2b'; g.fillRect(0, h - 15, w, 15); g.fillStyle = '#fff4dc'; g.font = `700 10px ${FONT}`; g.textAlign = 'center'; g.fillText(['मेला', 'सर्कस', 'दंगल'][p.id % 3], w / 2, h - 4); g.fillStyle = '#3b2230'; g.beginPath(); g.arc(w / 2, 18, 9, 0, 7); g.fill(); g.fillRect(w / 2 - 12, 26, 24, 10); torn(g, w, h, p.id); });
    const chai = this.poster((g, w, h) => { g.fillStyle = '#f7f2d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4383a'; g.font = `700 11px ${FONT}`; g.textAlign = 'center'; g.fillText('HOT', w / 2, 12); g.fillText('CHAI', w / 2, 23); g.fillStyle = '#222'; g.font = `700 8px ${FONT}`; g.fillText('since 87', w / 2, 44); torn(g, w, h, 19); });
    const notice = this.poster((g, w, h) => { g.fillStyle = '#fbf8ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5a9c'; g.fillRect(0, 0, w, 11); g.fillStyle = '#fff'; g.font = `700 8px ${FONT}`; g.textAlign = 'center'; g.fillText('TODAY', w / 2, 8); g.fillStyle = '#c4383a'; g.font = `700 14px ${FONT}`; g.fillText('मेला', w / 2, 27); g.fillStyle = '#666'; for (let i = 0; i < 5; i++) g.fillRect(5, 32 + i * 4, w - 10 - (i % 2) * 8, 1); });
    const stain = this.poster((g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(x / 10, y / 16, p.id + 3, 4) - Math.hypot(x / w - 0.5, y / h - 0.45) * 0.7; if (v > 0.24) { g.fillStyle = `rgba(66,54,46,${Math.min(0.6, v)})`; g.fillRect(x, y, 1, 1); } } }, 64, 64);
    stain.alphaTest = 0.02;
    const put = (m: THREE.Material, x: number, y: number, w: number, h: number, rot: number) => {
      const g = new DecalGeometry(front, new THREE.Vector3(x, y, z), new THREE.Euler(0, 0, rot), new THREE.Vector3(w, h, 0.5));
      const d = new THREE.Mesh(g, m); d.receiveShadow = true; d.renderOrder = 1; this.decals.add(d);
    };
    if (p.wear > 0.3) for (let i = 0; i < 3; i++) put(stain, x0 + 0.6 + r() * (x1 - x0 - 1.2), 0.6 + r() * 1.1, 1.2 + r(), 1.1 + r() * 0.6, r() * 6);
    this.posters(p, { film, chai, notice }, (m, x, y, rot) => put(m, x, y, 0.5, 0.65, rot));
  }

  /** A decal laid over the ground: a small patch that follows the same height map, so it bends with every bump. */
  protected groundDecal(mat: THREE.Material, x: number, z: number, w: number, d: number, rot = 0) {
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w * 4), Math.ceil(d * 4)).rotateX(-Math.PI / 2).rotateY(rot).translate(x, 0, z), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, this.land.height(p.getX(i), p.getZ(i)) + 0.012);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; this.decals.add(m);
  }

  /* ---------- trees, grass, windows ---------- */

  /** Canopies are balls of cut-out leaf cards whose normals point outwards, so they catch light like one round thing. */
  protected canopy(cards: number, r: number, size: number, seed: number, squash = 0.8) {
    const q = new THREE.PlaneGeometry(size, size), out: THREE.BufferGeometry[] = [], rand = rng(seed);
    for (let i = 0; i < cards; i++) {
      const v = 1 - (2 * (i + 0.5)) / cards, a = i * 2.39996, s = Math.sqrt(1 - v * v), d = new THREE.Vector3(Math.cos(a) * s, v, Math.sin(a) * s), g = q.clone();
      const rot = new THREE.Matrix4().lookAt(new THREE.Vector3(d.x * 0.6, d.y * 0.5 + 0.25, Math.abs(d.z) + 0.7), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationZ(rand() * 6.28));
      g.applyMatrix4(rot).translate(d.x * r, d.y * r * squash, d.z * r);
      const n = g.attributes.normal, p = g.attributes.position;
      for (let j = 0; j < n.count; j++) { const m = new THREE.Vector3().fromBufferAttribute(p, j).normalize().lerp(d, 0.5).add(new THREE.Vector3(0, 0.25, 0)).normalize(); n.setXYZ(j, m.x, m.y, m.z); }
      out.push(g);
    }
    return mergeGeometries(out);
  }
  /** Plants trees where it is told to. kind 0 and 1 are round trees, 2 is a coconut palm. */
  protected forest(spots: Spot[], quality: Quality) {
    const greens = [['#1f4a34', '#2f6b3c', '#458a48', '#66ab55', '#93cc68'], ['#35531f', '#4f7a2a', '#719a35', '#98bb48', '#c2d964']];
    const trunkGeo = new THREE.CylinderGeometry(0.09, 0.15, 1.1, 7).translate(0, 0.5, 0), trunkMat = pbr(bake(32, 64, bark, { wrap: true }));
    const mats = greens.map((c, i) => cutoutMaterial(bake(48, 48, leaves(c, 3 + i)), 0.02));
    const geo = [this.canopy(quality === 'low' ? 12 : 22, 0.52, 0.95, 5), this.canopy(quality === 'low' ? 12 : 22, 0.5, 0.95, 9, 1.05)];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    const put = (g: THREE.BufferGeometry, mat: THREE.Material, list: Spot[], dy: number, vary: boolean) => {
      for (const part of cells(list, (s) => s.x, (s) => s.z)) {
      const mesh = new THREE.InstancedMesh(g, mat, part.length);
      part.forEach((s, i) => { q.setFromAxisAngle(up, vary ? (hash(i, 3) - 0.5) * 0.9 : 0); m4.compose(new THREE.Vector3(s.x, this.land.height(s.x, s.z) + dy * s.s, s.z), q, new THREE.Vector3(s.s, s.s, s.s)); mesh.setMatrixAt(i, m4); if (vary) mesh.setColorAt(i, tint.setHSL(0.24 + hash(i, 5) * 0.06, 0.25, 0.80 + hash(i, 6) * 0.14)); });
      mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); this.group.add(mesh);
      }
    };
    const round = [0, 1].map((kd) => spots.filter((s) => s.kind === kd)), palms = spots.filter((s) => s.kind === 2);
    round.forEach((l, i) => { put(trunkGeo, trunkMat, l, 0, false); put(geo[i], mats[i], l, i ? 1.5 : 1.38, true); });
    // coconut palms
    const palmTrunk = new THREE.CylinderGeometry(0.06, 0.12, 2.3, 7, 6).translate(0, 1.15, 0), pp = palmTrunk.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setX(i, pp.getX(i) + Math.pow(pp.getY(i) / 2.3, 2) * 0.35);
    const frond = bake(64, 24, (x, y, t) => { const u = x / 64, mid = 12, half = Math.sin(Math.min(1, u * 1.15 + 0.08) * Math.PI) * 11, off = Math.abs(y - mid), leaf = off < half && ((x + off) % 4 < 2.6 || off < 1.5); t.a = leaf ? 1 : 0; const c = off < 1.2 ? [150, 160, 80] : (x + off) % 4 < 1.3 ? [92, 152, 70] : [58, 116, 60]; t.r = c[0]; t.g = c[1]; t.b = c[2]; });
    const fr: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1.35, 0.5, 6, 1).translate(0.66, 0, 0).rotateX(-1.2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j); p.setY(j, p.getY(j) + 0.32 * x - 0.5 * x * x); } g.rotateY((i / 9) * 6.283 + (i % 2) * 0.2).translate(0.35, 2.3, 0); const n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 0.9, 0.43); fr.push(g); }
    put(palmTrunk, trunkMat, palms, 0, true); put(mergeGeometries(fr), cutoutMaterial(frond, 0.02), palms, 0, true);
    return mats[0];
  }

  protected grass(count: number, ok: (x: number, z: number) => boolean) {
    const tuft = bake(24, 20, (x, y, t) => { const c = Math.floor(x / 4), h = 6 + hash(c, 1, 2) * 13, bend = Math.round((hash(c, 2, 2) - 0.5) * 6 * (1 - y / 20)), lx = (x - bend + 24) % 4; t.a = y > 20 - h && lx < 2.4 - (1 - (y - 20 + h) / h) * 1.2 ? 1 : 0; const g = y < 9 ? [178, 220, 120] : y < 14 ? [124, 184, 88] : [84, 144, 74]; t.r = g[0]; t.g = g[1]; t.b = g[2]; });
    const flower = bake(24, 20, (x, y, t) => { const c = Math.floor(x / 8), cy = 5 + c * 3, dx = (x % 8) - 4, dy = y - cy, head = dx * dx + dy * dy < 7; t.a = head || (dx === 0 && y > cy) ? 1 : 0; const g = head ? (dx * dx + dy * dy < 1.5 ? [250, 214, 80] : [255, 244, 236]) : [90, 150, 76]; t.r = g[0]; t.g = g[1]; t.b = g[2]; });
    const quad = (r: number) => { const g = new THREE.PlaneGeometry(0.62, 0.42).translate(0, 0.2, 0).rotateY(r), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0.2); return g; };
    const geo = mergeGeometries([quad(0.35), quad(-0.6)]), r = rng(77), a: THREE.Matrix4[] = [], b: THREE.Matrix4[] = [];
    for (let tries = 0; a.length + b.length < count && tries < count * 9; tries++) {
      const x = r() * (this.land.w + 6) - 3, z = r() * (this.land.h + 6) - 3;
      if (!ok(x, z)) continue;
      const s = 0.7 + r() * 0.6; (r() > 0.88 ? b : a).push(new THREE.Matrix4().makeScale(s, s, s).setPosition(x, this.land.height(x, z) - 0.02, z));
    }
    ([[a, tuft], [b, flower]] as const).forEach(([list, tex]) => {
      const mat = cutoutMaterial(tex, 0.09);
      for (const part of cells(list, (m) => m.elements[12], (m) => m.elements[14])) { const m = new THREE.InstancedMesh(geo, mat, part.length); part.forEach((v, i) => m.setMatrixAt(i, v)); m.receiveShadow = true; m.computeBoundingSphere(); m.layers.set(NEAR); this.group.add(m); }
    });
  }

  protected windowMesh() {
    if (!this.windows.length) return;
    const parts = this.windows.map((v) => {
      const g = new THREE.PlaneGeometry(v.w, v.h), room = new Float32Array(16);
      for (let i = 0; i < 4; i++) room.set([v.w, v.h, v.id, hash(Math.floor(v.id * 9999), 3)], i * 4);
      g.setAttribute('aRoom', new THREE.BufferAttribute(room, 4));
      return g.rotateY((v.face * Math.PI) / 2).translate(v.x + v.face * 0.02, v.y, v.z + (v.face ? 0 : 0.02));
    });
    this.group.add(new THREE.Mesh(mergeGeometries(parts), windowMaterial()));
  }

  /* ---------- lamps ---------- */

  protected lampPost(x: number, z: number, tall = 2.5, arm = 0.44) {
    const k = this.kit, b = this.land.height(x, z);
    k.cyl('metal', '#59616e', 0.06, 0.045, tall, x, b, z, 7); k.box('metal', '#59616e', Math.abs(arm) + 0.06, 0.05, 0.05, x + arm / 2, b + tall - 0.05, z);
    const m = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#ffb85c', emissiveIntensity: 0 }), l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), m);
    l.position.set(x + arm, b + tall - 0.12, z); this.glow.push(m); this.group.add(l); this.lamps.push(new THREE.Vector3(x + arm, b + tall - 0.3, z));
  }
  setNight(n: number, bio: number) {
    for (const m of this.glow) m.emissiveIntensity = m.userData.bio ? n * 1.6 * bio : (m.userData.day ?? 0) + n * (m.emissiveMap ? (m.userData.night ?? 0.85) : 4);
    glowLevel(n);
  }
}
