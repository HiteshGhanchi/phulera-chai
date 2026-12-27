import * as THREE from 'three';
import { mix, mul, rgb, type RGB } from './bake';
import { Grid } from './grid';

/** Animals, two frames each, seen from the side and facing right. */
export type AnimalId = 'cow' | 'dog' | 'cat' | 'goat' | 'buffalo' | 'pigeon' | 'crow' | 'egret' | 'monkey' | 'hen' | 'camel';
type Draw = (g: Grid, f: number) => void;
const INK: RGB = [44, 27, 36];
const legs = (g: Grid, xs: number[], y: number, h: number, c: RGB, f: number) => xs.forEach((x, i) => g.rect(x + (f ? (i % 2 ? 1 : -1) : 0), y, 2, h, i % 2 ? mul(c, 0.72) : c));

export const ANIMALS: Record<AnimalId, { name: string; w: number; h: number; size: number; draw: Draw }> = {
  cow: { name: 'Cow', w: 48, h: 34, size: 1.9, draw: (g, f) => { const c = rgb('#efe6d6'), d = rgb('#a8764c'); legs(g, [12, 16, 29, 33], 22, 10, c, f); g.block(10, 11, 27, 13, c, 3); g.oval(17, 14, 5, 3.5, d); g.oval(28, 19, 5, 3, d); g.oval(31, 10, 5, 4, c); g.rect(9, 13, 1, 11, mul(c, 0.7)); g.rect(8, 23, 3, 4, d); g.oval(40, 12 + f, 5, 5, c); g.block(42, 13 + f, 5, 5, mix(c, [230, 160, 150], 0.4), 1); g.rect(41, 10 + f, 2, 2, INK); g.rect(35, 9 + f, 4, 2, d); g.rect(38, 4 + f, 1, 4, [110, 96, 84]); g.rect(41, 4 + f, 1, 4, [110, 96, 84]); g.rect(34, 17, 3, 2, [214, 60, 60]); g.dot(35, 19, [240, 196, 70]); } },
  buffalo: { name: 'Buffalo', w: 50, h: 34, size: 2.0, draw: (g, f) => { const c = rgb('#4a434c'); legs(g, [12, 17, 30, 35], 23, 9, c, f); g.block(9, 11, 31, 14, c, 4); g.oval(42, 15 + f, 6, 5, c); g.block(44, 16 + f, 5, 5, mul(c, 1.3), 1); g.rect(43, 13 + f, 2, 2, [240, 236, 226]); for (let i = 0; i < 8; i++) g.rect(40 - i, 9 + f - Math.sin(i / 2.6) * 3 + (i > 5 ? 2 : 0), 2, 2, [150, 140, 134]); g.rect(8, 13, 1, 13, mul(c, 0.7)); } },
  dog: { name: 'Street dog', w: 30, h: 22, size: 1.1, draw: (g, f) => { const c = rgb('#c98f52'); legs(g, [7, 10, 18, 21], 14, 7, c, f); g.block(6, 8, 17, 8, c, 2); g.oval(23, 7, 4.5, 4.5, c); g.block(25, 7, 5, 4, mix(c, [255, 255, 255], 0.3), 1); g.rect(29, 7, 1, 1, INK); g.rect(24, 6, 1, 2, INK); g.block(19, 3, 3, 5, mul(c, 0.7), 1); for (let i = 0; i < 6; i++) g.rect(5 - i * 0.6, 8 - i + (f ? 1 : 0), 2, 1, c); g.rect(8, 14, 10, 2, mix(c, [255, 255, 255], 0.5)); } },
  cat: { name: 'Cat', w: 24, h: 18, size: 0.8, draw: (g, f) => { const c = rgb('#e2a05a'); legs(g, [6, 8, 14, 16], 12, 5, c, f); g.block(5, 7, 13, 7, c, 2); for (let i = 0; i < 4; i++) g.rect(7 + i * 3, 7, 1, 4, mul(c, 0.7)); g.oval(18.5, 6.5, 4, 3.8, c); g.rect(15, 1, 2, 3, c); g.rect(20, 1, 2, 3, c); g.rect(19, 6, 1, 1, [60, 130, 80]); for (let i = 0; i < 7; i++) g.rect(4 - (i > 3 ? 0 : i * 0.4) + f, 8 - i, 1, 1, c); } },
  goat: { name: 'Goat', w: 30, h: 25, size: 1.15, draw: (g, f) => { const c = rgb('#7a5a48'); legs(g, [7, 10, 18, 21], 15, 9, c, f); g.block(6, 8, 18, 9, c, 2); g.rect(8, 9, 7, 5, [238, 232, 222]); g.oval(24, 6, 3.6, 4, c); g.block(25, 6, 5, 4, c, 1); g.rect(25, 5, 1, 1, [250, 220, 90]); g.rect(26, 10, 2, 4, [230, 224, 212]); g.rect(22, 0, 1, 4, [150, 140, 130]); g.rect(20, 5, 3, 2, mul(c, 0.7)); g.rect(5, 6, 2, 3, c); } },
  pigeon: { name: 'Pigeon', w: 16, h: 12, size: 0.42, draw: (g, f) => { const c = rgb('#8a93a8'); g.oval(7, 6, 5, 3.4, c); g.oval(12, 3.5 + f * 2, 2.2, 2.2, rgb('#5f7a86')); g.rect(14, 4 + f * 2, 2, 1, [220, 160, 90]); g.dot(12, 3 + f * 2, [240, 120, 60]); g.rect(1, 5, 4, 2, mul(c, 0.7)); g.rect(6, 5, 4, 1, mul(c, 0.6)); g.rect(7, 9, 1, 2, [214, 90, 80]); g.rect(9, 9, 1, 2, [214, 90, 80]); } },
  crow: { name: 'Crow', w: 18, h: 13, size: 0.5, draw: (g, f) => { const c = rgb('#33313e'); g.oval(8, 7, 5.6, 3.6, c); g.oval(13, 4 + f, 2.8, 2.6, mix(c, [150, 150, 160], 0.35)); g.rect(15, 4 + f, 3, 1, [60, 56, 62]); g.dot(13, 3 + f, [240, 240, 230]); g.rect(0, 7, 5, 2, mul(c, 0.8)); g.rect(8, 10, 1, 2, INK); g.rect(10, 10, 1, 2, INK); } },
  egret: { name: 'White egret', w: 20, h: 26, size: 0.95, draw: (g, f) => { const c = rgb('#fbfaf4'); g.rect(8 + f, 17, 1, 8, [70, 66, 60]); g.rect(11, 17, 1, 8, [70, 66, 60]); g.oval(9, 14, 6, 4, c); g.rect(13, 6, 2, 8, c); g.rect(14, 3, 2, 5, c); g.oval(15, 3.5, 2.2, 2, c); g.rect(17, 3, 3, 1, [240, 176, 60]); g.dot(15, 3, INK); g.rect(2, 13, 4, 2, mul(c, 0.86)); } },
  monkey: { name: 'Monkey', w: 28, h: 26, size: 1.05, draw: (g, f) => { const c = rgb('#a58a68'); g.block(8, 11, 11, 11, c, 3); g.rect(9 + f, 20, 3, 5, c); g.rect(16 - f, 20, 3, 5, mul(c, 0.8)); g.oval(18, 8, 5.4, 5.4, c); g.oval(20, 9, 3.4, 3.6, rgb('#d98f7a')); g.rect(19, 7, 1, 2, INK); g.rect(22, 7, 1, 2, INK); g.block(17, 13, 3, 8, mul(c, 0.85), 1); for (let i = 0; i < 13; i++) g.rect(7 - Math.sin(i / 4) * 4, 20 - i * 1.3, 2, 2, mul(c, 0.8)); } },
  hen: { name: 'Hen', w: 18, h: 17, size: 0.6, draw: (g, f) => { const c = rgb('#b5532f'); g.oval(8, 9, 5.6, 4.4, c); g.oval(13, 5 + f, 2.6, 2.8, mul(c, 1.15)); g.rect(12, 1 + f, 3, 2, [220, 40, 50]); g.rect(15, 5 + f, 2, 1, [240, 180, 60]); g.dot(13, 4 + f, INK); g.block(1, 3, 4, 7, mul(c, 0.65), 1); g.rect(7, 13, 1, 3, [230, 160, 60]); g.rect(10, 13, 1, 3, [230, 160, 60]); } },
  camel: { name: 'Camel', w: 52, h: 46, size: 2.5, draw: (g, f) => { const c = rgb('#cf9f66'); legs(g, [12, 16, 29, 33], 26, 18, c, f); g.block(10, 16, 28, 12, c, 4); g.oval(23, 14, 8, 7, c); g.block(36, 8, 5, 15, c, 2); g.oval(42, 7 + f, 5, 4, c); g.block(44, 7 + f, 6, 4, mul(c, 0.94), 1); g.rect(42, 5 + f, 2, 2, INK); g.block(17, 12, 13, 12, rgb('#b5283f'), 1); g.rect(17, 15, 13, 1, [242, 200, 74]); g.rect(17, 21, 13, 1, [242, 200, 74]); for (let i = 0; i < 6; i++) g.rect(18 + i * 2, 24, 1, 2, [242, 200, 74]); } },
};

function sheet(id: AnimalId) {
  const a = ANIMALS[id], c = document.createElement('canvas'); c.width = a.w * 2; c.height = a.h;
  const x = c.getContext('2d')!;
  for (let f = 0; f < 2; f++) { const g = new Grid(a.w, a.h); a.draw(g, f); g.outline(INK); const d = x.createImageData(a.w, a.h); d.data.set(g.px); x.putImageData(d, f * a.w, 0); }
  return c;
}
export function animalUrl(id: AnimalId) { const a = ANIMALS[id], c = document.createElement('canvas'); c.width = a.w; c.height = a.h; c.getContext('2d')!.drawImage(sheet(id), 0, 0); return c.toDataURL(); }

/** One animal that stands about, moves its head, and now and then takes a few steps. */
export class Animal {
  group = new THREE.Group();
  private tex: THREE.CanvasTexture; private mesh: THREE.Mesh; private shade: THREE.Mesh; private t = Math.random() * 9; private home: number; private goal: number;
  constructor(id: AnimalId, x: number, private y: (x: number, z: number) => number, z: number, private roam = 1.6, private pace = 0.5) {
    const a = ANIMALS[id], h = (a.size * a.h) / a.w; this.home = this.goal = x;
    this.tex = new THREE.CanvasTexture(sheet(id)); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.repeat.set(0.5, 1);
    const g = new THREE.PlaneGeometry(a.size, h).translate(0, h / 2, 0), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.62, 0.78);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide })); this.mesh.rotation.x = -0.32; this.mesh.receiveShadow = true;
    this.shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); this.shade.castShadow = true;
    this.group.add(this.mesh, this.shade); this.group.position.set(x, y(x, z), z);
  }
  update(dt: number) {
    this.t += dt; const p = this.group.position, d = this.goal - p.x, walk = Math.abs(d) > 0.05;
    if (walk) { p.x += Math.sign(d) * Math.min(Math.abs(d), dt * this.pace); this.mesh.scale.x = this.shade.scale.x = Math.sign(d); p.y = this.y(p.x, p.z); }
    else if (this.roam && this.t > 5 + (this.home % 5)) { this.t = 0; this.goal = this.home + (Math.random() - 0.5) * 2 * this.roam; }
    this.tex.offset.x = (walk ? Math.floor(this.t * 5) % 2 : this.t % 4 < 0.7 ? 1 : 0) * 0.5;
  }
}
