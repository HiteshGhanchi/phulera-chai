import * as THREE from 'three';
import { ANIMALS, Animal, type AnimalId } from '../gfx/animals';
import { canvasTexture } from '../gfx/bake';
import { hash } from '../gfx/noise';
import { U } from '../gfx/shaders';
import type { Look } from '../gfx/sprites';
import { Actor, LEAN, type Dir } from './actor';
import type { Mat } from './kit';
import type { Place } from './map';
import { PROPS, type PropId } from './props';
import { FONT, Scape, type Land, type Tick } from './scape';
import { vehicle, VEHICLES, type VehicleId, type Vehicle } from './vehicles';

/** Fills in the parts of a place that most city buildings share. */
export function spot(id: number, name: string, sign: string, signHi: string | undefined, x: number, y: number, w: number, h: number, wall: string, band: string, roof: string, tall: number, more: Partial<Place> = {}): Place {
  return { id, name, sign, signHi, x, y, w, h, wall, band, roof, tall, kind: 'flat', wear: 0.25, door: [x + Math.floor(w / 2), y + h - 1], lit: true, ...more };
}
export interface Facade { skin: Mat; floors: number; balcony?: string; trim?: string; every?: number; /** Leave the front clear from here to here, for a screen. */ clear?: [number, number] }

/** One lane of moving traffic. It never hits you: whoever is nearest brakes. */
interface Car { g: THREE.Group; x: number; v: number; top: number; len: number }
interface Lane { z: number; way: 1 | -1; cars: Car[]; stops: number[] }

/** A person who only walks up and down, so the streets feel busy. */
class Stroller extends Actor {
  private at: number; private way: 1 | -1; private clock = Math.random() * 4; private pause = 0;
  constructor(look: Look, private west: number, private east: number, private z: number, private pace: number, along = Math.random()) {
    super('walker', look); this.at = west + (east - west) * along; this.way = Math.random() < 0.5 ? 1 : -1;
  }
  stroll(t: Tick, height: (x: number, z: number) => number) {
    const near = Math.abs(t.player.z - this.z) < 0.9 && (t.player.x - this.at) * this.way > 0 && Math.abs(t.player.x - this.at) < 1.1;
    this.clock += t.dt; this.pause -= t.dt;
    if (near) this.pause = 0.5;
    const go = this.pause <= 0;
    if (go) { this.at += this.way * this.pace * t.dt; if (this.at > this.east || this.at < this.west) { this.way = this.at > this.east ? -1 : 1; this.pause = 1.5; } }
    this.dir = (go ? (this.way > 0 ? 'right' : 'left') : 'down') as Dir; this.frame(go ? [0, 1, 0, 3][Math.floor(this.clock * 6) % 4] : 0);
    this.group.position.set(this.at, height(this.at, this.z), this.z);
    this.shade.rotation.y = Math.atan2(U.uSunDir.value.x, U.uSunDir.value.z); this.sprite.rotation.x = LEAN;
  }
}

/** A place outdoors made from squares, buildings, props and traffic. The city, the junction and the highway are all this. */
export abstract class Region extends Scape {
  protected grid: string[][];
  protected lanes: Lane[] = [];
  protected walkers: Stroller[] = [];
  protected animals: Animal[] = [];
  protected spinning: THREE.Object3D[] = [];
  /** Red light for the road just now? */
  protected red = false;

  constructor(id: string, name: string, land: Land, places: Place[]) {
    super(id, name, land, places);
    this.grid = Array.from({ length: land.h }, () => Array.from({ length: land.w }, () => '.'));
    for (const p of places) { this.fill(p.x, p.y, p.x + p.w, p.y + p.h, 'B'); this.grid[p.door[1]][p.door[0]] = 'D'; }
  }
  protected fill(x0: number, z0: number, x1: number, z1: number, c = '#') { for (let z = Math.max(0, z0); z < Math.min(this.land.h, z1); z++) for (let x = Math.max(0, x0); x < Math.min(this.land.w, x1); x++) this.grid[z][x] = c; }
  tile(x: number, y: number) { return this.grid[y]?.[x] ?? ''; }
  walkable(x: number, y: number) { const t = this.tile(x, y); return t === '.' || t === 'D'; }

  /* ---------- putting things down ---------- */

  /** Puts a prop on the ground and blocks the squares under it. */
  protected prop(id: PropId, x: number, z: number, ry = 0, scale = 1) {
    const p = PROPS[id]; this.kit.at(x, this.land.height(x, z), z, ry, () => p.draw(this.kit), scale);
    const n = ((p as { size?: number }).size ?? 1) * scale, turned = Math.abs(Math.sin(ry)) > 0.7;
    // Most things are shallow, so they take one row of squares, however they are placed.
    const hw = turned ? 0 : Math.max(0, n / 2 - 0.25), hd = turned ? Math.max(0, n / 2 - 0.25) : 0;
    this.fill(Math.floor(x - hw), Math.floor(z - hd), Math.floor(x + hw) + 1, Math.floor(z + hd) + 1);
  }
  /** A vehicle that stands still. It becomes part of the street, so it costs almost nothing. */
  protected park(id: VehicleId, x: number, z: number, ry = 0, color?: string) {
    const v = VEHICLES[id] as Vehicle, turned = Math.abs(Math.sin(ry)) > 0.7, hw = (turned ? 1 : v.len) / 2 - 0.1, hd = (turned ? v.len : 1) / 2 - 0.1;
    this.kit.at(x, this.land.height(x, z), z, ry, () => v.draw(this.kit, color ?? v.color));
    this.fill(Math.floor(x - hw), Math.floor(z - hd), Math.floor(x + hw) + 1, Math.floor(z + hd) + 1);
  }
  protected animal(id: AnimalId, x: number, z: number, roam = 1.6, y = this.land.height) { const a = new Animal(id, x, y, z, roam); this.animals.push(a); this.group.add(a.group); }
  protected stroll(look: Look, from: number, to: number, z: number, pace = 1.3) { const w = new Stroller(look, from, to, z, pace); this.walkers.push(w); this.group.add(w.group); }
  protected lane(z: number, way: 1 | -1, list: VehicleId[], gap: number, top: number, stops: number[] = []) {
    const a = -this.land.margin - 4; let x = a + hash(z, 1) * 4;
    const cars = list.map((id, i) => { const v = VEHICLES[id] as Vehicle, g = vehicle(id); g.rotation.y = way > 0 ? 0 : Math.PI; this.group.add(g); x += v.len / 2; const c = { g, x, v: top, top: top * (0.86 + hash(i, z) * 0.28), len: v.len }; x += v.len / 2 + gap * (0.6 + hash(z, i, 3) * 0.9); return c; });
    this.lanes.push({ z, way, cars, stops });
  }
  /** Words on a board. The size is in squares. */
  protected board(lines: string[], x: number, y: number, z: number, w: number, h: number, [bg, edge, ink]: [string, string, string], { ry = 0, lit = false, tilt = -0.12, legs = false, day = 0 } = {}) {
    const R = 56, t = canvasTexture(Math.round(w * R), Math.round(h * R), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = edge; g.lineWidth = 2; g.strokeRect(2.5, 2.5, cw - 5, ch - 5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
      lines.forEach((s, i) => { let size = Math.min(30, (ch / lines.length) * 0.78); do g.font = `700 ${size--}px ${FONT}`; while (g.measureText(s).width > cw - 12 && size > 6); g.fillText(s, cw / 2, (ch * (i + 0.54)) / lines.length); });
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0 }));
    m.material.userData.day = day; if (lit) this.glow.push(m.material);
    m.position.set(x + Math.sin(ry) * 0.04, y + h / 2, z + Math.cos(ry) * 0.04); m.rotation.set(tilt, ry, 0, 'YXZ'); m.receiveShadow = true; this.group.add(m);
    this.kit.at(x, y, z, ry, () => { this.kit.box('metal', '#3a3f48', w + 0.08, h + 0.08, 0.05, 0, -0.04, 0, 0, tilt); if (legs) for (const s of [-w / 2 + 0.15, w / 2 - 0.15]) this.kit.cyl('metal', '#59616e', 0.045, 0.045, y, s, -y, -0.03, 6); });
    return m;
  }
  /** A tall building. Shops below, floors above, and the odd things people keep on roofs. */
  protected tower(p: Place, f: Facade) {
    const k = this.kit, x0 = p.x + 0.12, x1 = p.x + p.w - 0.12, z0 = p.y, z1 = p.y + p.h - 0.1, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, up = 2.85, step = 1.18, T = up + f.floors * step, doorX = p.door[0] + 0.5, trim = f.trim ?? p.band;
    p.tall = T;
    k.box(f.skin === 'glass' ? 'concrete' : f.skin, p.wall, w, up, d, cx, 0, cz); k.box(f.skin, f.skin === 'glass' ? '#ffffff' : p.wall, w, T - up, d, cx, up, cz);
    k.box('concrete', '#8b8378', w + 0.16, 0.14, d + 0.12, cx, 0, cz);
    // the ground floor: lit glass between pillars
    for (let i = 0; i < p.w; i++) { const x = p.x + i + 0.5; k.box('plain', trim, 0.12, 1.6, 0.1, p.x + i + (i ? 0 : 0.12), 0.1, z1 + 0.03); if (Math.abs(x - doorX) > 0.9) { k.box('metal', '#dfe5ea', 0.92, 1.3, 0.04, x, 0.2, z1 + 0.02); this.windows.push({ x, y: 0.86, z: z1 + 0.03, face: 0, w: 0.82, h: 1.18, id: hash(p.id, i, 4) }); } }
    this.door({ ...p, modern: true }, doorX, z1);
    k.box('plain', trim, w + 0.2, 0.12, 0.6, cx, 1.68, z1 + 0.26); k.box('glow', '#ffe3a8', w - 0.4, 0.03, 0.06, cx, 1.65, z1 + 0.44);
    const own = p.signColors ?? [p.roof, '#fff4dc', '#fff4dc'];
    this.board(p.signHi ? [p.sign, p.signHi] : [p.sign], cx, 1.84, z1 + 0.24, Math.min(w * 0.9, p.signW ?? 5), p.signHi ? 0.86 : 0.62, own as [string, string, string], { lit: true });
    for (let n = 0; n < f.floors; n++) {
      const y = up + n * step, every = f.every ?? 1;
      if (f.skin === 'glass') { k.box('metal', trim, w + 0.06, 0.1, d + 0.06, cx, y, cz); continue; }
      k.box('plain', trim, w + 0.1, 0.09, d + 0.1, cx, y - 0.02, cz);
      for (let i = 0; i < p.w; i += every) {
        const x = p.x + i + 0.5 * every; if (x > x1 - 0.3 || (f.clear && x > f.clear[0] && x < f.clear[1])) continue;
        k.box('plain', '#fbf6ea', 0.72 * every, 0.86, 0.05, x, y + 0.16, z1 + 0.015); this.windows.push({ x, y: y + 0.59, z: z1 + 0.03, face: 0, w: 0.6 * every, h: 0.72, id: hash(p.id, i, n * 7) });
        if (f.balcony && (i + n) % 2 === 0) { k.box('plain', f.balcony, 0.96, 0.07, 0.42, x, y + 0.06, z1 + 0.2); for (let b = 0; b < 6; b++) k.box('metal', '#4a4f58', 0.03, 0.32, 0.03, x - 0.42 + b * 0.168, y + 0.13, z1 + 0.39); k.box('metal', '#4a4f58', 0.94, 0.04, 0.04, x, y + 0.44, z1 + 0.39); if (hash(i, n, 5) > 0.5) k.box('plain', ['#d9485f', '#f0c04a', '#3f8fb8', '#f4efe2'][Math.floor(hash(i, n, 6) * 4)], 0.36, 0.34, 0.03, x + 0.1, y + 0.12, z1 + 0.42); else if (hash(i, n, 7) > 0.5) for (let b = 0; b < 3; b++) k.ball('plain', ['#4f8f3c', '#6aa84f'][b % 2], 0.1, x - 0.25 + b * 0.14, y + 0.22, z1 + 0.3); }
        else if (hash(i, n, p.id) > 0.66) { k.box('metal', '#e8ebee', 0.4, 0.26, 0.2, x + 0.2, y - 0.12, z1 + 0.1); k.cyl('plain', '#5b6470', 0.09, 0.09, 0.02, x + 0.16, y, z1 + 0.2, 9, Math.PI / 2); }
      }
      for (const face of [-1, 1] as const) for (let i = 1; i < d - 0.6; i += 1.6) this.windows.push({ x: face < 0 ? x0 : x1, y: y + 0.6, z: z0 + i, face, w: 0.7, h: 0.72, id: hash(p.id, i, n * 3 + face) });
    }
    k.box('plain', trim, w + 0.16, 0.3, d + 0.16, cx, T - 0.04, cz); k.box('concrete', '#a59b8c', w - 0.2, 0.05, d - 0.2, cx, T + 0.25, cz);
    k.cyl('plain', '#26262e', 0.5, 0.5, 0.8, x0 + 1, T + 0.4, cz, 14); k.box('concrete', '#c4bcae', 1.4, 0.9, 1.2, x1 - 1.1, T + 0.26, cz - 0.4); k.ball('glow', '#ff4a3a', 0.08, x1 - 1.1, T + 1.25, cz - 0.4);
  }
  /** Far buildings that you only ever see the outline of. */
  protected skyline(x0: number, x1: number, z: number, low: number, high: number, seed: number, face: 0 | 1 = 0) {
    const k = this.kit, C = ['#c9b8a4', '#b8c4cc', '#d9c4a4', '#a9b8c4', '#cbb0a0', '#c4ccc0'];
    for (let x = x0, i = 0; x < x1; i++) {
      const w = 2.4 + hash(i, seed) * 2.6, h = low + hash(i, seed, 2) * (high - low), c = C[Math.floor(hash(i, seed, 3) * C.length)], glass = hash(i, seed, 4) > 0.72, d = 2.6;
      k.box(glass ? 'glass' : 'mosaic', glass ? '#ffffff' : c, w, h, d, x + w / 2, 0, z); k.box('plain', '#8d8579', w + 0.1, 0.2, d + 0.1, x + w / 2, h, z);
      if (!glass) for (let y = 1; y < h - 0.6; y += 1.2) for (let a = 0.6; a < w - 0.3; a += 1) if (hash(a * 10, y * 10, seed) > 0.25) this.windows.push({ x: x + a, y, z: z + d / 2 + 0.01, face: 0, w: 0.5, h: 0.6, id: hash(a * 7, y * 3, seed + i) });
      x += w + 0.25 + face;
    }
  }

  /** Is there a moving car here? */
  hits(x: number, z: number) { return this.lanes.some((l) => Math.abs(l.z - z) < 0.85 && l.cars.some((c) => Math.abs(c.x - x) < c.len / 2 + 0.8)); }
  update(t: Tick) {
    this.red = t.time % 22 > 15;
    const lo = -this.land.margin - 6, hi = this.land.w + this.land.margin + 6, span = hi - lo;
    for (const l of this.lanes) {
      const danger = Math.abs(t.player.z - 0.1 - l.z) < 0.95 ? t.player.x : null, light = this.red ? l.stops : [];
      for (const c of l.cars) {
        let room = 99; const ahead = (x: number) => { const d = (x - c.x) * l.way; if (d > -0.4) room = Math.min(room, d); };
        if (danger !== null) ahead(danger - l.way * (c.len / 2 + 0.9));
        for (const s of light) { const d = (s - c.x) * l.way - c.len / 2; if (d > -0.2 && d < 6) room = Math.min(room, Math.max(0, d)); }
        for (const o of l.cars) if (o !== c) { let d = (o.x - c.x) * l.way; if (d < 0) d += span; room = Math.min(room, d - (o.len + c.len) / 2 - 0.5); }
        const want = room < 0.05 ? 0 : Math.min(c.top, room * 1.7); c.v += (want - c.v) * Math.min(1, t.dt * (want < c.v ? 9 : 1.6)); if (c.v < 0.03) c.v = 0;
        c.x += l.way * c.v * t.dt; if (c.x > hi) c.x -= span; if (c.x < lo) c.x += span;
        c.g.position.set(c.x, this.land.height(Math.min(this.land.w, Math.max(0, c.x)), l.z) + (c.v > 0.5 ? Math.abs(Math.sin(t.time * 11 + c.len * 9)) * 0.012 : 0), l.z);
      }
    }
    for (const w of this.walkers) if (Math.abs(w.group.position.x - t.player.x) < 26 || !w.group.position.y) { w.stroll(t, this.land.height); const p = w.group.position; w.group.visible = !this.serving || Math.abs(p.x - t.player.x) > 3.4 || p.z < t.player.z - 3.6; }
    for (const a of this.animals) a.update(t.dt);
    for (const s of this.spinning) s.rotation.z += t.dt * 1.1;
  }
}
export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];
