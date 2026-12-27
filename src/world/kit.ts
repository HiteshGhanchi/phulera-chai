import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, pbr, PX } from '../gfx/bake';
import { concrete, curtain, mosaic, shutter } from '../gfx/citypaint';
import { bark, metalPlate, plain, woodGrain } from '../gfx/paint';

/** `glow` is light itself: bulbs, screens, tail lights, neon. It gets brighter after dark. */
export type Mat = 'plain' | 'wood' | 'metal' | 'bark' | 'concrete' | 'mosaic' | 'glass' | 'shutter' | 'glow';
const KINDS: Mat[] = ['plain', 'wood', 'metal', 'bark', 'concrete', 'mosaic', 'glass', 'shutter', 'glow'];
const empty = () => Object.fromEntries(KINDS.map((k) => [k, []])) as unknown as Record<Mat, THREE.BufferGeometry[]>;
const light = new THREE.MeshBasicMaterial({ vertexColors: true });
export const glowLevel = (night: number) => { light.color.setScalar(0.78 + night * 1.35); };
let shared: Record<Mat, THREE.Material> | null = null;
function materials() {
  return (shared ??= {
    plain: pbr(bake(64, 64, plain, { wrap: true, bump: 1 }), { vertexColors: true }),
    wood: pbr(bake(64, 64, woodGrain, { wrap: true, bump: 2 }), { vertexColors: true }),
    metal: pbr(bake(64, 64, metalPlate, { wrap: true, bump: 0.6 }), { vertexColors: true }),
    bark: pbr(bake(64, 64, bark, { wrap: true, bump: 2.5 }), { vertexColors: true }),
    concrete: pbr(bake(64, 64, concrete, { wrap: true, bump: 1.4 }), { vertexColors: true }),
    mosaic: pbr(bake(64, 64, mosaic, { wrap: true, bump: 0.8 }), { vertexColors: true }),
    glass: pbr(bake(64, 64, curtain, { wrap: true, bump: 0.7 }), { vertexColors: true }),
    shutter: pbr(bake(64, 64, shutter, { wrap: true, bump: 1.4 }), { vertexColors: true }),
    glow: light,
  });
}

/** Collects many small coloured shapes and joins them, so a street full of things is only a few draw calls. */
export class Kit {
  private parts = empty();

  add(mat: Mat, g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
    const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = flat.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (m) flat.applyMatrix4(m);
    this.parts[mat].push(flat);
    return this;
  }
  /** x and z are the middle, y is the bottom. */
  box(mat: Mat, color: string, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, s = PX / 64;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a * s + x * 0.37, uv.getY(i) * b * s + z * 0.21); }
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y + h / 2, z);
    return this.add(mat, g, color, m);
  }
  cyl(mat: Mat, color: string, r0: number, r1: number, h: number, x: number, y: number, z: number, sides = 8, rx = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(r1, r0, h, sides);
    return this.add(mat, g, color, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y + h / 2, z));
  }
  ball(mat: Mat, color: string, r: number, x: number, y: number, z: number, sy = 1) {
    return this.add(mat, new THREE.IcosahedronGeometry(r, 1), color, new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y, z));
  }
  ring(mat: Mat, color: string, r: number, t: number, x: number, y: number, z: number, ry = 0, rx = 0) {
    return this.add(mat, new THREE.TorusGeometry(r, t, 5, 16), color, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z));
  }
  /** A thin bar between two points: wires, cycle frames, balloon strings. */
  bar(mat: Mat, color: string, a: [number, number, number], b: [number, number, number], t: number) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return this.add(mat, new THREE.BoxGeometry(t, len, t), color, new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  /** Cuts a side view out of a sheet and gives it thickness: car bodies, roofs, arches. Points are [along x, up]. */
  cut(mat: Mat, color: string, points: [number, number][], thick: number, x: number, y: number, z: number, ry = 0, bevel = 0.03) {
    const s = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1 });
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
    return this.add(mat, g, color, new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeTranslation(0, 0, -thick / 2 + bevel)).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)));
  }
  /** Runs `make` around the origin, then moves and turns what it made. */
  at(x: number, y: number, z: number, ry: number, make: () => void, scale = 1) {
    const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y, z), start = KINDS.map((k) => this.parts[k].length);
    make(); KINDS.forEach((k, i) => this.parts[k].slice(start[i]).forEach((g) => g.applyMatrix4(m)));
    return this;
  }
  cycle(x: number, z: number, color: string, ry = 0, y = 0) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), start = Object.fromEntries(Object.entries(this.parts).map(([k, v]) => [k, v.length]));
    for (const s of [-0.36, 0.36]) { this.ring('plain', '#2b2730', 0.25, 0.028, s, 0.28, 0); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; this.bar('metal', '#c9ccd2', [s + Math.cos(a) * 0.24, 0.28 + Math.sin(a) * 0.24, 0], [s - Math.cos(a) * 0.24, 0.28 - Math.sin(a) * 0.24, 0], 0.008); } }
    const f = (a: [number, number, number], b: [number, number, number]) => this.bar('metal', color, a, b, 0.036);
    f([-0.36, 0.28, 0], [-0.1, 0.62, 0]); f([-0.36, 0.28, 0], [0, 0.26, 0]); f([0, 0.26, 0], [-0.1, 0.62, 0]);
    f([-0.1, 0.6, 0], [0.26, 0.62, 0]); f([0, 0.26, 0], [0.26, 0.62, 0]); f([0.26, 0.72, 0], [0.36, 0.28, 0]);
    this.box('plain', '#3a2a24', 0.2, 0.05, 0.1, -0.12, 0.64, 0); this.bar('metal', '#d5d8dd', [0.25, 0.74, -0.17], [0.25, 0.74, 0.17], 0.03);
    for (const [k, v] of Object.entries(this.parts)) v.slice(start[k]).forEach((g) => g.applyMatrix4(m));
    return this;
  }
  /** `whole` keeps everything in one piece, for things that move. */
  flush(group: THREE.Object3D, cast = true, whole = false) {
    for (const [k, list] of Object.entries(this.parts)) {
      if (!list.length) continue;
      const clean = list.map((g) => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); return g; });
      // Joined by neighbourhood, so streets you can't see are skipped.
      const near = new Map<string, THREE.BufferGeometry[]>();
      for (const g of clean) { const p = g.attributes.position, key = whole ? '' : `${Math.floor(p.getX(0) / 11)},${Math.floor(p.getZ(0) / 10)}`; near.get(key)?.push(g) ?? near.set(key, [g]); }
      for (const part of near.values()) {
        const mesh = new THREE.Mesh(mergeGeometries(part), materials()[k as Mat]);
        mesh.castShadow = cast && k !== 'glow'; mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    this.parts = empty();
  }
}
