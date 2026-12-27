import * as THREE from 'three';
import { SPRITE_H, SPRITE_W, spriteSheet, type Look } from '../gfx/sprites';
import type { Pt } from './map';

export type Dir = 'down' | 'up' | 'left' | 'right';
export const STEP: Record<Dir, Pt> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.62, 0.78);
  return g;
})();
export const LEAN = -0.32;

/** A flat pixel person standing in a 3D street. A second, unseen copy turns to the sun so the shadow has the right shape. */
export class Actor {
  group = new THREE.Group();
  sprite: THREE.Mesh; shade: THREE.Mesh; ghost?: THREE.Mesh;
  tex: THREE.Texture;
  x = 0; y = 0; dir: Dir = 'down';
  /** 0..1 along the current step, or -1 when standing still. */
  t = -1; private from: Pt = [0, 0]; private rest = 0; private walked = 0; speed = 5;
  bubble: THREE.Sprite | null = null;
  /** Somewhere between squares: you are driving. */
  loose: Pt | null = null;

  constructor(public id: string, look: Look, isPlayer = false, sharp = 1) {
    this.tex = spriteSheet(look, sharp);
    const h = (SPRITE_H / SPRITE_W) * 1.18, mat = new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
    this.sprite = new THREE.Mesh(GEO, mat);
    this.sprite.scale.set(0.98, h, 1); this.sprite.rotation.x = LEAN; this.sprite.receiveShadow = true;
    this.shade = new THREE.Mesh(GEO, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.shade.scale.set(1, h * 0.9, 1); this.shade.castShadow = true;
    this.group.add(this.sprite, this.shade);
    if (isPlayer) {
      // Shows through walls and trees as a soft shape, so you never lose yourself.
      this.ghost = new THREE.Mesh(GEO, new THREE.MeshBasicMaterial({ map: this.tex, color: 0x9fd8ff, alphaTest: 0.5, transparent: true, opacity: 0.42, depthFunc: THREE.GreaterDepth, depthWrite: false }));
      this.ghost.scale.copy(this.sprite.scale); this.ghost.rotation.x = LEAN; this.ghost.renderOrder = 20;
      this.group.add(this.ghost);
    }
    this.frame(0);
  }
  frame(f: number) {
    const row = this.dir === 'down' ? 2 : this.dir === 'up' ? 1 : 0;
    this.tex.offset.set(f / 4, row / 3);
    const s = this.dir === 'left' ? -1 : 1;
    this.sprite.scale.x = Math.abs(this.sprite.scale.x) * s;
    if (this.ghost) this.ghost.scale.x = this.sprite.scale.x;
  }
  place(x: number, y: number, dir: Dir = this.dir) { this.x = x; this.y = y; this.dir = dir; this.t = -1; this.frame(0); }
  face(p: Pt) { const dx = p[0] - this.x, dy = p[1] - this.y; this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; this.frame(0); }
  step(dir: Dir) { this.dir = dir; this.from = [this.x, this.y]; this.x += STEP[dir][0]; this.y += STEP[dir][1]; this.t = Math.min(0.5, this.rest); this.rest = 0; }
  get moving() { return this.t >= 0; }
  /** Returns true at the moment a step ends. */
  update(dt: number, height: (x: number, z: number) => number, origin: THREE.Vector3, sun: THREE.Vector3) {
    let done = false, x = this.loose ? this.loose[0] - 0.5 : this.x, y = this.loose ? this.loose[1] - 0.5 : this.y;
    if (this.t >= 0) {
      this.t += dt * this.speed;
      if (this.t >= 1) { this.rest = this.t - 1; this.t = -1; this.walked++; done = true; this.frame(0); }
      else { x = this.from[0] + (this.x - this.from[0]) * this.t; y = this.from[1] + (this.y - this.from[1]) * this.t; this.frame(this.t < 0.6 ? (this.walked % 2 ? 1 : 3) : 0); }
    }
    this.group.position.set(origin.x + x + 0.5, origin.y + height(x + 0.5, y + 0.5), origin.z + y + 0.62);
    this.shade.rotation.y = Math.atan2(sun.x, sun.z);
    if (this.bubble) this.bubble.position.y = 2.25 + Math.abs(Math.sin(performance.now() / 260)) * 0.12;
    return done;
  }
  mark(tex: THREE.Texture | null) {
    if (this.bubble) { this.group.remove(this.bubble); this.bubble = null; }
    if (tex) { this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false })); this.bubble.scale.set(0.62, 0.62, 1); this.bubble.renderOrder = 30; this.group.add(this.bubble); }
  }
}
