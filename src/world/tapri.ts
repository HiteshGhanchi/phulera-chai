import * as THREE from 'three';
import { canvasTexture } from '../gfx/bake';
import { clamp } from '../gfx/noise';
import { U } from '../gfx/shaders';
import { dish, shelf, soundBox } from '../gfx/food';
import type { Look } from '../gfx/sprites';
import { Animal } from '../gfx/animals';
import { POT, Shift, type Cash, type Cup, type Event, type Guest } from '../game/shift';
import { Actor } from './actor';
import { lanterns } from './shop';
import { loadCart, loadThings, TOP, type Thing } from './models';
import type { World } from './world';

type V3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HOME: Record<'pot' | 'water' | 'leaves' | 'milk' | 'sugar' | 'bucket', V3> = { pot: v3(-0.06, TOP + 0.152, -0.02), leaves: v3(-0.4, TOP, -0.31), milk: v3(0.24, TOP, -0.3), water: v3(0.45, TOP, -0.29), sugar: v3(0.31, TOP, 0.2), bucket: v3(-0.21, TOP, 0.375) };
const PLATE = v3(0.02, TOP + 0.15, 0.36), BOX = v3(0.7, TOP, 0.13), STACK = v3(-0.86, TOP, -0.29), TRAY = v3(-0.63, TOP, 0.09), POT_TURN = 0.2;
const slot = (i: number, size: number) => { const cols = size > 6 ? 4 : 3, gap = 0.47 / cols; return v3(TRAY.x - (cols - 1) * gap / 2 + (i % cols) * gap, TOP + 0.007, TRAY.z + (size > 3 ? (Math.floor(i / cols) ? 0.085 : -0.075) : 0)); };
/** Where things stand: spread out on a wide screen, or stacked in depth so a phone sees them all. The box waits to the right. */
const WIDE = [...Object.values(HOME), STACK, TRAY, PLATE].map((p) => p.clone());
const SLIM = [v3(0.08, TOP + 0.152, -0.11), v3(-0.21, TOP, -0.35), v3(0.35, TOP, -0.34), v3(-0.42, TOP, -0.36), v3(0.27, TOP, 0.24), v3(0.345, TOP, 0.425), v3(-0.43, TOP, -0.09), v3(-0.17, TOP, 0.28), v3(0.26, TOP + 0.15, 0.52)];
/** Snacks stand on a shelf behind everything else, high enough to see over the pot. */
const SHELF = v3(0.03, TOP + 0.245, -0.55), plateAt = (i: number, n: number) => SHELF.clone().add(v3((i - (n - 1) / 2) * 0.172 - 0.05, 0.008, 0.008));
const ease = (t: number) => t * t * (3 - 2 * t);

const TEA = { good: new THREE.Color('#a5602c'), weak: new THREE.Color('#cfa06a'), water: new THREE.Color('#5d7a80'), leaf: new THREE.Color('#5a2410') };
const NOTE: Record<number, [string, string, string]> = { 10: ['#b9825a', '#6d3a1e', 'दस'], 20: ['#c3c455', '#5f6417', 'बीस'], 50: ['#6fc3cf', '#17606f', 'पचास'], 100: ['#a99ad2', '#4a3585', 'सौ'], 200: ['#f0a53c', '#8a4208', 'दो सौ'] };
/** The town's own money: a cup of chai, a kite, and big numbers. */
function noteFace(v: number) {
  const [paper, ink, hi] = NOTE[v];
  const t = canvasTexture(256, 118, (c, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.globalAlpha = 0.22; c.lineWidth = 1; for (let i = 0; i < 26; i++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, i * 5 + Math.sin(x / 19 + i * 0.6) * 5); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = '#fff6df'; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(w / 2, h / 2, 34, 44, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = ink; c.fillRect(w / 2 - 15, h / 2 - 8, 26, 24); c.lineWidth = 4; c.beginPath(); c.arc(w / 2 + 13, h / 2 + 3, 8, -1.6, 1.6); c.stroke(); c.lineWidth = 3; for (const s of [-8, 1]) { c.beginPath(); c.moveTo(w / 2 + s, h / 2 - 14); c.quadraticCurveTo(w / 2 + s + 6, h / 2 - 22, w / 2 + s, h / 2 - 30); c.stroke(); }
    c.textAlign = 'center'; c.font = '700 56px "Mukta", sans-serif'; c.fillText(String(v), v > 99 ? 58 : 48, 70); c.fillText(String(v), w - (v > 99 ? 58 : 48), 92); c.font = '700 19px "Mukta", sans-serif'; c.fillText(hi, 46, 100); c.fillText('PHULERA', w - 66, 30);
  }); t.flipY = false;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; return t;
}
function coinFace(v: number) {
  const t = canvasTexture(96, 96, (c, w) => { const g = c.createRadialGradient(36, 30, 4, 48, 48, 50); g.addColorStop(0, v === 5 ? '#ffe9a8' : '#ffffff'); g.addColorStop(1, v === 5 ? '#c08a2c' : '#8f959c'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.strokeStyle = c.fillStyle = v === 5 ? '#5c3a0a' : '#2f343b'; c.lineWidth = 4; c.beginPath(); c.arc(48, 48, 39, 0, 7); c.stroke(); c.font = '700 58px "Mukta", sans-serif'; c.textAlign = 'center'; c.fillText(String(v), 48, 68); }); t.flipY = false;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t;
}
/** A clean, flat note. */
const CARD = new THREE.PlaneGeometry(0.186, 0.086).rotateX(-Math.PI / 2); { const uv = CARD.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }
const soft = () => canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

/** Real tongues of fire: blue where the gas comes out, yellow at the tips. */
function fire() {
  const N = 20, pos: number[] = [], uv: number[] = [], id: number[] = [], index: number[] = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.283, c = Math.cos(a), s = Math.sin(a), k = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const w = (u - 0.5) * 0.042, r = 0.078 + v * 0.105; pos.push(c * r - s * w, 0.108 + v * 0.095, s * r + c * w); uv.push(u, v); id.push(i); } index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('id', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(index);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uHigh: { value: 1 } },
    vertexShader: 'attribute float id; varying vec2 vUv; varying float vId; uniform float uTime,uHigh; void main(){ vUv=uv; vId=id; vec3 p=position; float k=uv.y*(.75+.25*sin(uTime*11.+id*2.3)+.18*sin(uTime*23.+id*5.1)); p.y=.108+(p.y-.108)*k*uHigh; p.xz*=1.+uv.y*(uHigh-1.)*.45; p.x+=uv.y*uv.y*.006*sin(uTime*9.+id); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 vUv; varying float vId; uniform float uTime,uHigh;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=vUv; q.x=(q.x-.5)*2.; float w=n(vec2(q.x*2.+vId*7.,q.y*3.-uTime*5.)); q.x+=(w-.5)*.7*q.y; float body=1.-smoothstep(.0,.85*(1.-q.y*.9),abs(q.x)); body*=1.-smoothstep(.72,1.,q.y+w*.25);
        vec3 blue=vec3(.10,.32,1.6), gold=vec3(2.6,1.0,.16); vec3 c=mix(blue,gold,smoothstep(.22,.75,q.y+(w-.5)*.35)*uHigh); gl_FragColor=vec4(c*body*(1.1+w*.5),body); }` });
  const f = new THREE.Mesh(g, m); f.renderOrder = 3; return { mesh: f, high: m.uniforms.uHigh };
}

/** While pouring, the pot stands behind the cup, so you can see how full it is. */
const POUR_TURN = 1.0;
const lip = (tilt: number) => v3(-0.215, 0.15, 0).applyAxisAngle(v3(0, 0, 1), tilt).applyAxisAngle(v3(0, 1, 0), POUR_TURN);

interface Fly { o: THREE.Object3D; from: V3; to: V3; t: number; len: number; arc: number; turn?: [number, number]; mid?: () => void; done?: () => void; half: boolean }
interface Body { a: Actor; g: Guest; x: number; z: number; gone: boolean }
/** What a tap can land on. */
type Hit = { k: 'pot' | 'stove' | 'water' | 'leaves' | 'milk' | 'stack' | 'sugar' | 'bucket' | 'goat' | 'guest' | 'jar' } | { k: 'dish'; id: string } | { k: 'cup'; cup: Cup } | { k: 'cash'; cash: Cash; where: 'paid' | 'box' | 'hand' };
export interface Report { event(e: Event): void; tip(text: string): void; sound(s: 'clink' | 'pour' | 'sugar' | 'paper' | 'coin' | 'bad' | 'good' | 'splash' | 'fire'): void; served(why: string): void; changed(diff: number): void; hold(pour: boolean): void }

/** Your tapri, seen from your own eyes. Everything on the counter is a sculpted thing you pick up. */
export class Tapri {
  group = new THREE.Group(); shift: Shift | null = null; busy = false;
  private things = new Map<string, THREE.Mesh>(); private make!: (t: Thing) => THREE.Mesh;
  private cups = new Map<number, { g: THREE.Group; tea: THREE.Mesh; at: V3 }>(); private cash = new Map<number, { m: THREE.Mesh; at: V3; where: string }>(); private shelf: THREE.Group | null = null; private plates = new Map<string, { g: THREE.Group; at: V3 }>();
  private people: Body[] = []; private mats = new Map<number, THREE.Material>();
  private fire = fire(); private flame = new THREE.PointLight('#ff9a3c', 0, 1.6, 1.8); private bulb = new THREE.PointLight('#ffc27a', 0, 4, 1.6); private lamp!: THREE.Mesh;
  /** Daylight coming back off your own shirt, so the side of things facing you is not black. */
  private fill = new THREE.PointLight('#ffe9cf', 0, 2.6, 1.1);
  private soup!: THREE.Mesh; private foam!: THREE.InstancedMesh; private stream!: THREE.Mesh; private bits!: THREE.InstancedMesh; private bit: { p: V3; v: V3; life: number }[] = [];
  private steam: THREE.Sprite[] = []; private flies: { s: THREE.Sprite; k: number }[] = []; private puddles: THREE.Mesh[] = []; private goat = new Animal('goat', 0, () => 0, 0, 0);
  private moves: Fly[] = []; private held: Hit | null = null; private sticky = false; private down: { x: number; y: number; t: number } | null = null; private ptr = new THREE.Vector2(0, -0.2); private pan = 0; private panTo = 0; private dragPan = false;
  private tilt = 0; private pouring: Cup | null = null; private spilling = 0; private clock = 0; private ray = new THREE.Raycaster(); private potAt = HOME.pot.clone(); private spoonFull = false; private stack: THREE.Mesh[] = [];
  ready: Promise<void>;

  constructor(private world: World, private looks: Look[], private report: Report) { this.ready = this.build(); }

  private async build() {
    const [cart, make] = await Promise.all([loadCart(), loadThings()]); this.make = make; this.group.add(cart('cart'), cart('counter'), cart('awning'));
    const put = (n: Thing, at: V3, turn = 0) => { const m = make(n); m.position.copy(at); m.rotation.y = turn; this.things.set(n, m); this.group.add(m); return m; };
    put('stove', HOME.pot.clone().setY(TOP)); put('pot', HOME.pot, POT_TURN); put('tray', TRAY); put('leaves', HOME.leaves, 0.6); put('milk', HOME.milk, 0.4); put('water', HOME.water); put('sugar', HOME.sugar); put('cashbox', BOX); put('bucket', HOME.bucket, 0.5).scale.setScalar(0.62); this.spoonHome();
    for (let i = 0; i < 7; i++) { const c = make('cup'); c.position.set(STACK.x + (i > 3 ? 0.135 : 0), TOP + (i % 4) * 0.052, STACK.z - (i > 3 ? 0.02 : 0)); c.rotation.y = i * 1.7; this.stack.push(c); this.group.add(c); }
    // Firefly jar: glows by itself after dark.
    const jar = make('jar'); jar.material = new THREE.MeshPhysicalMaterial({ color: '#dff4ea', transparent: true, opacity: 0.22, roughness: 0.06, side: THREE.DoubleSide, depthWrite: false }); jar.castShadow = false; jar.position.set(0.96, TOP, -0.36); jar.renderOrder = 2; this.group.add(jar);
    const dot = soft(); for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#c8ff5a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(0.034); this.flies.push({ s, k: i * 1.7 }); this.group.add(s); }
    // Light: the fire, and a bare bulb under the awning.
    this.fire.mesh.position.set(-0.06, TOP, -0.02); this.flame.position.set(-0.06, TOP + 0.2, 0.2); this.bulb.position.set(0.3, 1.86, 0.05); this.group.add(this.fire.mesh);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffb45a', emissiveIntensity: 0, roughness: 0.2 })); this.lamp.position.copy(this.bulb.position); const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 5).translate(0, 0.14, 0), new THREE.MeshStandardMaterial({ color: '#1c1a1c' })), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.035, 10).translate(0, 0.04, 0), new THREE.MeshStandardMaterial({ color: '#b98a3a', metalness: 0.9, roughness: 0.4 })); this.lamp.add(wire, cap); this.group.add(this.lamp);
    // Tea in the pot, and the foam that climbs when it boils.
    const disc = new THREE.RingGeometry(0.0005, 0.172, 36, 7).rotateX(-Math.PI / 2); this.soup = new THREE.Mesh(disc, new THREE.MeshPhysicalMaterial({ color: '#5d7a80', roughness: 0.16, clearcoat: 0.6, side: THREE.DoubleSide })); this.soup.receiveShadow = true; this.things.get('pot')!.add(this.soup);
    this.foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshStandardMaterial({ color: '#d9ad78', roughness: 0.32 }), 90); this.foam.frustumCulled = false; this.things.get('pot')!.add(this.foam);
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.007, 1, 10, 6).translate(0, -0.5, 0), new THREE.MeshPhysicalMaterial({ color: '#a5602c', roughness: 0.08, clearcoat: 1 })); this.stream.visible = false; this.group.add(this.stream);
    this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0045, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 70); this.bits.frustumCulled = false; this.bits.count = 0; this.group.add(this.bits);
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#fff4e4', transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 6; this.steam.push(s); this.group.add(s); }
    for (const v of Object.keys(NOTE)) this.mats.set(+v, new THREE.MeshStandardMaterial({ map: noteFace(+v), roughness: 0.85, side: THREE.DoubleSide })); for (const v of [1, 2, 5]) this.mats.set(v, new THREE.MeshStandardMaterial({ map: coinFace(v), roughness: 0.32, metalness: 0.45 }));
    this.goat.group.visible = false; this.group.add(this.goat.group); this.soupLook(0);
  }
  private slim = false;
  private arrange(slim: boolean) {
    this.slim = slim; [...Object.values(HOME), STACK, TRAY, PLATE].forEach((p, i) => p.copy((slim ? SLIM : WIDE)[i])); const at = (k: Thing, p: V3) => this.things.get(k)!.position.copy(p);
    for (const k of ['pot', 'leaves', 'milk', 'water', 'sugar', 'bucket'] as const) at(k, HOME[k]); at('stove', HOME.pot.clone().setY(TOP)); at('tray', TRAY); this.potAt.copy(HOME.pot); this.spoonHome(); this.moves = this.moves.filter((f) => ![...this.things.values()].includes(f.o as THREE.Mesh));
    this.stack.forEach((c, i) => c.position.set(STACK.x + (i > 3 ? 0.135 : 0), TOP + (i % 4) * 0.052, STACK.z - (i > 3 ? 0.02 : 0))); this.fire.mesh.position.set(HOME.pot.x, TOP, HOME.pot.z); this.flame.position.set(HOME.pot.x, TOP + 0.2, HOME.pot.z + 0.22); this.pan = this.panTo = 0; this.paying = false; if (this.shift) this.settleCash();
  }
  private spoonHome() { const s = this.things.get('spoon') ?? (() => { const m = this.make('spoon'); this.things.set('spoon', m); this.group.add(m); return m; })(); s.position.set(HOME.sugar.x + 0.03, TOP + 0.092, HOME.sugar.z - 0.02); s.rotation.set(0, 0.5, 0); this.spoonFull = false; }

  /* ---------- opening and closing ---------- */

  private lit: THREE.Group | null = null;
  open(shift: Shift, stage = 0) {
    if (this.lit) this.group.remove(this.lit); this.lit = lanterns(stage, TOP); this.group.add(this.lit);
    this.shift = shift; this.busy = false; const w = this.world, p = this.group.getWorldPosition(v3(0, 0, 0)); this.fill.position.set(-0.1, TOP + 0.75, 1.15); this.group.add(this.flame, this.bulb, this.fill);
    if (shift.menu.length || shift.ting) { this.shelf = shelf(1.06); this.shelf.position.copy(SHELF); shift.menu.forEach((id, i) => { const g = dish(id), at = plateAt(i, shift.menu.length); g.position.copy(at).sub(SHELF); g.rotation.y = i * 1.3; this.plates.set(id, { g, at }); this.shelf!.add(g); }); if (shift.ting) { const b = soundBox(); b.position.set(0.47, 0.008, 0.02); this.shelf.add(b); } this.group.add(this.shelf); }
    w.pose = { eye: p.clone(), look: p.clone(), fov: 50 }; w.near(true); w.view = 'tapri'; w.cut(); this.arrange(w.camera.aspect < 0.95); this.frame(0);
  }
  close() {
    if (this.lit) this.group.remove(this.lit); this.lit = null;
    this.shift = null; this.held = null; this.moves = []; for (const b of this.people) this.group.remove(b.a.group); this.people = []; for (const c of this.cups.values()) this.group.remove(c.g); this.cups.clear(); for (const c of this.cash.values()) this.group.remove(c.m); this.cash.clear(); if (this.shelf) this.group.remove(this.shelf); this.shelf = null; this.plates.clear();
    this.goat.group.visible = false; this.stream.visible = false; this.potAt.copy(HOME.pot); this.tilt = 0; this.things.get('pot')!.position.copy(HOME.pot); this.things.get('pot')!.rotation.set(0, POT_TURN, 0); this.spoonHome(); this.group.remove(this.flame, this.bulb, this.fill); this.report.hold(false);
    this.arrange(false); const w = this.world; w.pose = null; w.near(false); w.view = 'walk'; w.cut();
  }

  /* ---------- what you touch ---------- */

  /** Where a point on the counter is on the screen, from -1 to 1. */
  private project(p: V3) { return p.clone().add(this.group.getWorldPosition(v3(0, 0, 0))).project(this.world.camera); }
  private near(p: V3, r: number, at = this.ptr) { const c = this.world.camera, a = this.project(p), side = p.clone().add(v3(r, 0, 0)), b = this.project(side), size = Math.max(0.03, Math.abs(b.x - a.x) * c.aspect); return Math.hypot((a.x - at.x) * c.aspect, a.y - at.y) / size; }
  private targets(): [Hit, V3, number][] {
    const s = this.shift!, out: [Hit, V3, number][] = [[{ k: 'stack' }, STACK.clone().add(v3(0.06, 0.13, 0)), 0.15], [{ k: 'leaves' }, HOME.leaves.clone().setY(TOP + 0.1), 0.1], [{ k: 'milk' }, HOME.milk.clone().setY(TOP + 0.14), 0.1], [{ k: 'water' }, HOME.water.clone().setY(TOP + 0.1), 0.1], [{ k: 'sugar' }, HOME.sugar.clone().setY(TOP + 0.1), 0.115], [{ k: 'bucket' }, HOME.bucket.clone().setY(TOP + 0.08), 0.08], [{ k: 'stove' }, HOME.pot.clone().add(v3(0, -0.1, 0.22)), 0.1], [{ k: 'jar' }, v3(0.96, TOP + 0.09, -0.36), 0.06]];
    out.push([{ k: 'pot' }, HOME.pot.clone().add(v3(0.02, 0.08, 0)), 0.2]);
    for (const c of s.tray) { const m = this.cups.get(c.id); if (m) out.push([{ k: 'cup', cup: c }, m.at.clone().add(v3(0, 0.07, 0)), 0.075]); }
    for (const [where, list] of [['box', s.box], ['hand', s.hand], ['paid', s.front?.gave ?? []]] as const) for (const c of list) { const m = this.cash.get(c.id); if (m) out.push([{ k: 'cash', cash: c, where }, m.at.clone().add(v3(0, 0.012, 0)), c.v < 10 ? 0.036 : 0.09]); }
    for (const [id, q] of this.plates) out.push([{ k: 'dish', id }, q.at.clone().add(v3(0, 0.03, 0)), 0.075]);
    if (s.goat > 0) out.push([{ k: 'goat' }, v3(this.goatX, TOP + 0.35, -0.62), 0.26]); const b = this.front(); if (b) out.push([{ k: 'guest' }, v3(b.x, 1.35, b.z), 0.42]);
    return out;
  }
  private find(want?: (h: Hit) => boolean, reach = 1.1): Hit | null { let best: Hit | null = null, least = reach; for (const [h, p, r] of this.targets()) { if (want && !want(h)) continue; const d = this.near(p, r) * (h.k === 'guest' || h.k === 'pot' ? 1.25 : 1); if (d < least) { least = d; best = h; } } return best; }
  /** The goat comes up at the left of what you see, also on a phone and while you count money. */
  private get goatX() { return this.eyeX - (this.slim ? 0.3 : 0.7); } private eyeX = 0;
  private front() { const g = this.shift?.front; return g ? this.people.find((b) => b.g === g && !b.gone) : undefined; }

  pointer(kind: 'down' | 'move' | 'up', x: number, y: number) {
    if (!this.shift || this.busy) return; const was = this.ptr.clone(); this.ptr.set(x, y);
    if (kind === 'move') { if (this.dragPan && this.down) this.panTo = clamp(this.panTo - (x - was.x) * 0.9, -1, 1); return; }
    if (kind === 'down') {
      this.down = { x, y, t: performance.now() }; if (this.held && this.sticky) { this.sticky = false; return; }
      const h = this.find(); this.held = null; this.dragPan = !h; if (h) this.touch(h); return;
    }
    const tap = !!this.down && performance.now() - this.down.t < 260 && Math.hypot(x - this.down.x, y - this.down.y) < 0.05; this.down = null; this.dragPan = false; if (!this.held) return;
    // A quick tap keeps the thing in your hand. Tap again where it should go.
    if (tap && !this.sticky && !this.reached()) { this.sticky = true; return; }
    this.release();
  }
  /** Is the thing in your hand already over somewhere useful? */
  private reached() { const h = this.held!; return h.k === 'cup' ? !!this.find((t) => t.k === 'guest' || t.k === 'bucket', 1) && this.near(this.cups.get(h.cup.id)!.at, 0.09) > 1 : false; }
  private touch(h: Hit): void {
    const s = this.shift!, r = this.report, p = s.pot;
    if (h.k === 'cash') return this.money(h.cash, h.where);
    if (h.k === 'dish') return this.plate1(h.id);
    if (h.k === 'goat') { if (s.shoo()) { r.sound('good'); r.tip('Shoo! The goat runs off.'); } return; }
    if (h.k === 'stack') { const c = s.cup(); if (!c) return r.tip('The tray is full.'); this.addCup(c); r.sound('clink'); return; }
    if (h.k === 'water' || h.k === 'leaves' || h.k === 'milk') return this.add(h.k);
    if (h.k === 'stove') { if (p.cups) return r.tip('The fire is low. Good for keeping tea hot.'); const t = s.down(); if (!t) return r.tip(p.water ? 'It needs leaves and milk first.' : 'Pour water in the pot first.'); r.sound('fire'); r.tip(t === 'good' ? 'Perfect. Now drag the pot to a cup.' : 'You turned it down too soon. This tea is weak.'); return; }
    if (h.k === 'pot') { if (!p.cups) return p.water && p.leaf && p.milk ? this.touch({ k: 'stove' }) : r.tip(!p.water ? 'The pot is empty. Tap the water.' : !p.leaf ? 'Now the tea leaves.' : 'Now the milk.'); this.held = h; return; }
    if (h.k === 'sugar') { this.held = h; this.spoonFull = true; r.sound('sugar'); return; }
    if (h.k === 'cup') { this.held = h; return; }
    if (h.k === 'jar') return r.tip('Fireflies. They light up after dark.');
    if (h.k === 'guest') { const g = s.front!; if (g.stage === 'order') r.tip(g.want.length ? 'Drag a cup to them.' : 'Tap the snack they want.'); return; }
    if (h.k === 'bucket') r.tip('Drag a cup here to throw it away.');
  }
  private add(k: 'water' | 'leaves' | 'milk') {
    const s = this.shift!, p = s.pot, name = k === 'leaves' ? 'leaf' : k, m = this.things.get(k)!; if (this.moves.some((f) => f.o === m)) return;
    if (p.cups) return this.report.tip('There is still tea in the pot.'); if (p[name]) return this.report.tip('Already in.'); if (name !== 'water' && !p.water) return this.report.tip('Water first.');
    const over = HOME.pot.clone().add(v3(k === 'leaves' ? -0.13 : 0.16, 0.27, -0.02)), side = k === 'leaves' ? -1 : 1;
    this.fly(m, over, 0.28, 0.1, [0, side * 0.2], undefined, () => this.fly(m, over, 0.42, 0, [side * 0.2, side * 1.75], () => { s.add(name); this.report.sound(k === 'leaves' ? 'sugar' : 'splash'); this.scatter(over.clone().add(v3(-side * 0.1, -0.02, 0)), k === 'leaves' ? '#2a1208' : k === 'milk' ? '#fff8ea' : '#9fc4cf', 26, 0.03); }, () => this.fly(m, HOME[k], 0.3, 0.08, [side * 1.75, 0])));
  }
  private release() {
    const h = this.held!, s = this.shift!, r = this.report; this.held = null; this.sticky = false; r.hold(false); this.pouring = null;
    if (h.k === 'pot') { this.fly(this.things.get('pot')!, HOME.pot, 0.25, 0.03); return; }
    if (h.k === 'sugar') {
      const t = this.find((x) => x.k === 'cup', 1.7); const spoon = this.things.get('spoon')!;
      if (t?.k === 'cup' && this.spoonFull) { const at = this.cups.get(t.cup.id)!.at; s.sugar(t.cup); r.sound('sugar'); this.scatter(at.clone().add(v3(0, 0.2, 0)), '#ffffff', 22, 0.02); this.spoonFull = false; r.tip(`${t.cup.sugar} sugar`); }
      this.fly(spoon, v3(HOME.sugar.x + 0.03, TOP + 0.092, HOME.sugar.z - 0.02), 0.22, 0.05, undefined, undefined, () => this.spoonHome()); return;
    }
    if (h.k === 'cup') {
      const c = h.cup, m = this.cups.get(c.id); if (!m) return; const t = this.find((x) => x.k === 'guest' || x.k === 'bucket', 1.25);
      if (t?.k === 'bucket') { s.drop(c); this.cups.delete(c.id); this.fly(m.g, HOME.bucket.clone().setY(TOP + 0.05), 0.2, 0.05, undefined, undefined, () => this.group.remove(m.g)); r.sound('splash'); return; }
      if (t?.k === 'guest') {
        const why = s.give(c); if (why === 'empty') r.tip('Fill it first.'); else if (why === 'full') r.tip('They have their chai. Tap the snack they want.'); else if (!why) r.tip('They are paying now.');
        else { const b = this.front()!; this.cups.delete(c.id); this.fly(m.g, v3(b.x + 0.18, 1.02, b.z + 0.12), 0.24, 0.05, undefined, undefined, () => this.group.remove(m.g)); r.sound(why === 'good' ? 'good' : 'bad'); r.served(why); this.settleCash(); return; }
      }
    }
  }
  /** Lifts a plate off the shelf and hands it over. There is always another one. */
  private plate1(id: string) {
    const s = this.shift!, r = this.report, q = this.plates.get(id)!, b = this.front(), why = s.dish(id); if (why === 'no') { r.sound('bad'); r.tip('They did not ask for that.'); return; } if (!why || !b) return r.tip(s.front ? 'They are paying now.' : 'Nobody is here yet.');
    const g = q.g.clone(); g.position.copy(q.at); this.group.add(g); this.fly(g, v3(b.x - 0.15, 1.02, b.z + 0.14), 0.3, 0.12, undefined, undefined, () => this.group.remove(g)); r.sound('clink'); r.served('dish'); this.settleCash();
  }
  private money(c: Cash, where: 'paid' | 'box' | 'hand') {
    const s = this.shift!, r = this.report, g = s.front;
    if (where === 'paid') { const waits = g!.due; s.take(); r.sound('coin'); this.settleCash(); if (!waits) r.changed(0); return; }
    if (g?.stage !== 'pay') return r.tip('Your till. You take change from here.'); if (g.gave.length) return r.tip('Take their money first.');
    if (where === 'box') c = s.box.filter((x) => x.v === c.v).at(-1)!;
    s.pick(c); r.sound(c.v < 10 ? 'coin' : 'paper'); this.settleCash();
  }
  change() { const s = this.shift!, d = s.change(); if (d === null) return; if (d < 0) this.report.sound('bad'); else this.report.sound('coin'); this.settleCash(); this.report.changed(d); }

  /* ---------- moving parts ---------- */

  private fly(o: THREE.Object3D, to: V3, len: number, arc: number, turn?: [number, number], mid?: () => void, done?: () => void) { this.moves = this.moves.filter((f) => f.o !== o); this.moves.push({ o, from: o.position.clone(), to: to.clone(), t: 0, len, arc, turn, mid, done, half: false }); }
  private scatter(p: V3, color: string, n: number, spread: number) { this.bits.setColorAt(0, new THREE.Color(color)); (this.bits.material as THREE.MeshStandardMaterial).color.set(color); this.bit = Array.from({ length: n }, () => ({ p: p.clone().add(v3((Math.random() - 0.5) * spread, Math.random() * 0.05, (Math.random() - 0.5) * spread)), v: v3(0, -0.2 - Math.random() * 0.4, 0), life: 0.45 + Math.random() * 0.15 })); }
  private addCup(c: Cup) {
    const g = new THREE.Group(), m = this.make('cup'), i = this.shift!.tray.indexOf(c); m.rotation.y = c.id * 2.1; const tea = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: TEA.good, roughness: 0.14, clearcoat: 0.7 })); tea.visible = false; g.add(m, tea);
    const from = this.stack[i % 4]; g.position.copy(from.position); this.group.add(g); this.cups.set(c.id, { g, tea, at: slot(i, this.shift!.size) }); this.fly(g, slot(i, this.shift!.size), 0.22, 0.12);
  }
  /** Gives every note and coin its place: in the till, on the plate for change, or where the customer put it down. */
  private settleCash() {
    const s = this.shift; if (!s) return; const seen = new Set<number>();
    const place = (c: Cash, where: string, at: V3) => {
      seen.add(c.id); let m = this.cash.get(c.id);
      if (!m) { const mesh = c.v < 10 ? this.make('coin') : new THREE.Mesh(CARD); mesh.material = this.mats.get(c.v)!; mesh.castShadow = mesh.receiveShadow = true; mesh.position.copy(where === 'paid' ? at.clone().add(v3(-0.4, 0.3, -0.5)) : at); this.group.add(mesh); m = { m: mesh, at, where }; this.cash.set(c.id, m); if (where === 'paid') this.fly(mesh, at, 0.4, 0.12); }
      else if (m.where !== where || m.at.distanceToSquared(at) > 1e-6) { m.where = where; this.fly(m.m, at, 0.22, 0.09); }
      m.at = at; m.m.scale.setScalar(where === 'box' && c.v >= 10 ? 0.83 : 1); m.m.rotation.set(where === 'box' ? 0 : 0.5, 0, 0);
    };
    // Every value has its own stack: notes in two columns, coins in the third.
    const high = new Map<number, number>();
    for (const c of s.box) { const n = high.get(c.v) ?? 0; high.set(c.v, n + 1); if (c.v < 10) place(c, 'box', BOX.clone().add(v3(0.13 + (n % 2) * 0.05, 0.021 + Math.min(9, Math.floor(n / 2)) * 0.0055, { 1: -0.13, 2: -0.045, 5: 0.04 }[c.v as 1]))); else place(c, 'box', BOX.clone().add(v3(c.v === 10 || c.v === 50 || c.v === 200 ? -0.188 : -0.029, 0.022 + Math.min(16, n) * 0.0028, c.v < 50 ? -0.13 : c.v < 200 ? -0.04 : 0.05))); }
    // Money that changes hands is held up in front of you, notes in two columns and coins beside them.
    const near = this.slim ? 0.09 : 0, row = (list: Cash[], where: string) => { let notes = 0, coins = 0; for (const c of list) if (c.v < 10) { const i = coins++, up = Math.floor(i / 2); place(c, where, PLATE.clone().add(v3(0.31 + (i % 2) * 0.052 + near, up * 0.03, 0.02 - up * 0.046))); } else { const i = notes++, up = Math.floor(i / 2); place(c, where, PLATE.clone().add(v3((i % 2) * 0.2 - (list.length === 1 ? -0.1 : 0) + near, up * 0.045, 0.01 - up * 0.07))); } };
    row(s.hand, 'hand'); if (s.front?.stage === 'pay') row(s.front.gave, 'paid');
    for (const [id, m] of this.cash) if (!seen.has(id)) { this.cash.delete(id); if (m.where === 'hand') this.fly(m.m, v3(0.2, 1.1, -0.95), 0.25, 0.05, undefined, undefined, () => this.group.remove(m.m)); else this.group.remove(m.m); }
  }
  private soupLook(t: number) {
    const p = this.shift?.pot, mat = this.soup.material as THREE.MeshPhysicalMaterial, full = !p ? 0.7 : p.cups ? p.cups / POT : p.water ? 0.62 + (p.milk ? 0.2 : 0) : 0; this.soup.visible = full > 0.02; if (!this.soup.visible) { this.foam.count = 0; return; }
    const to = !p || p.cups ? TEA[p?.tea ?? 'good'] : p.milk ? TEA.weak.clone().lerp(TEA.good, clamp((p.heat - 0.45) * 1.8)) : p.leaf ? TEA.leaf : TEA.water; mat.color.lerp(to, 0.08);
    const foam = p && !p.cups ? p.foam : 0, y = 0.02 + full * 0.112 + foam * 0.03, boil = p ? (p.cups ? 0.05 : clamp((p.heat - 0.4) * 1.7)) : 0.1; this.soup.position.y = y; this.soup.scale.setScalar(0.97 + full * 0.05 > 1 ? 1.0 : 0.97 + full * 0.03);
    const a = this.soup.geometry.attributes.position, lift = (x: number, z: number) => (Math.sin(x * 60 + t * 9) * Math.sin(z * 52 - t * 11) + 0.5 * Math.sin(x * 110 - t * 17 + z * 90)) * 0.0055 * boil; for (let i = 0; i < a.count; i++) a.setY(i, lift(a.getX(i), a.getZ(i))); a.needsUpdate = true; this.soup.geometry.computeVertexNormals();
    // Bubbles sit on the tea, grow and burst. When it boils over there are many, and they climb.
    const n = Math.round(clamp(boil * 0.45 + foam * 0.7) * 90), m = new THREE.Matrix4(); this.foam.count = n;
    for (let i = 0; i < n; i++) { const life = (t * (0.5 + (i % 7) * 0.13) + i * 0.37) % 1, r = Math.sqrt((i * 0.618) % 1) * 0.158, ang = i * 2.4 + Math.floor(t * (0.5 + (i % 7) * 0.13) + i * 0.37), s = (0.006 + (i % 5) * 0.0034 + foam * 0.02) * Math.sin(life * Math.PI); m.makeScale(s, s * 0.75, s).setPosition(Math.cos(ang) * r, y + foam * 0.034 * (1 - (r / 0.16) ** 2 * 0.5), Math.sin(ang) * r); this.foam.setMatrixAt(i, m); } this.foam.instanceMatrix.needsUpdate = true;
  }

  /** Runs every frame, also when nobody is working, so the pot steams in the street. */
  update(dt: number) {
    if (!this.soup || !this.group.parent) return; this.clock += dt; const t = this.clock, s = this.shift, night = U.uNight.value; if (!this.world.room) this.soupLook(t);
    const lit = !s || (s.pot.water && !this.busy), high = !s ? 0.35 : s.pot.low || s.pot.cups ? 0.35 : 1; this.fire.mesh.visible = lit; this.fire.high.value += (high - this.fire.high.value) * Math.min(1, dt * 8); this.flame.intensity = lit ? (0.05 + 0.15 * this.fire.high.value) * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7.3)) * (1 + night) : 0;
    const dark = clamp((night - 0.2) * 1.6); this.bulb.intensity = 0.4 + dark * 2.1; this.fill.intensity = 1.35 - dark * 0.9; (this.lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15 + dark * 5; this.flies.forEach(({ s: f, k }) => { f.position.set(0.96 + Math.sin(t * 0.7 + k * 3) * 0.035, TOP + 0.075 + Math.sin(t * 0.9 + k * 5) * 0.045, -0.36 + Math.cos(t * 0.8 + k * 2) * 0.035); (f.material as THREE.SpriteMaterial).opacity = (0.12 + dark) * U.uBio.value * (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 + k * 4))); });
    this.drift(dt, t); if (!s) return;

    if (!this.busy) for (const e of s.update(dt)) {
      this.report.event(e); if (e.k === 'come') this.arrive(e.g); if (e.k === 'stolen') this.syncCups(); if (e.k === 'foam') { this.report.sound('splash'); this.puddle(HOME.pot.clone().setY(TOP + 0.003).add(v3(0, 0, 0.28)), 0.12); }
      if (e.k === 'end') return;
    }
    this.syncCups(); this.carry(dt); this.crowd(dt);
    for (const f of [...this.moves]) {
      f.t = Math.min(1, f.t + dt / f.len); const k = ease(f.t); f.o.position.lerpVectors(f.from, f.to, k); f.o.position.y += Math.sin(k * Math.PI) * f.arc; if (f.turn) f.o.rotation.z = f.turn[0] + (f.turn[1] - f.turn[0]) * k;
      if (!f.half && f.t > 0.55) { f.half = true; f.mid?.(); } if (f.t >= 1) { this.moves.splice(this.moves.indexOf(f), 1); f.done?.(); }
    }
    for (const m of this.cash.values()) if (!this.moves.some((f) => f.o === m.m)) m.m.position.y = m.at.y;
    if (s.front?.stage === 'pay' && s.front.gave.some((c) => !this.cash.has(c.id)) || (!this.cash.size && s.box.length)) this.settleCash();
    this.goat.group.visible = s.goat > 0; if (s.goat > 0) { this.goat.update(dt); const up = clamp(Math.min(3.2 - s.goat, 0.35) / 0.35); this.goat.group.position.set(this.goatX, 0.42 * up, -0.72 + Math.sin(t * 5) * 0.015); }
    for (const p of [...this.puddles]) { const m = p.material as THREE.MeshPhysicalMaterial; m.opacity -= dt * 0.045; if (m.opacity <= 0) { this.group.remove(p); this.puddles.splice(this.puddles.indexOf(p), 1); } }
    this.frame(dt);
  }
  private syncCups() {
    const s = this.shift!; for (const [id, m] of this.cups) if (!s.tray.some((c) => c.id === id)) { this.cups.delete(id); this.fly(m.g, v3(-0.7, TOP + 0.3, -0.7), 0.3, 0.1, undefined, undefined, () => this.group.remove(m.g)); }
    s.tray.forEach((c, i) => { const m = this.cups.get(c.id); if (!m) return; const at = slot(i, s.size), held = this.held?.k === 'cup' && this.held.cup === c; m.at = at; if (!held && !this.moves.some((f) => f.o === m.g)) m.g.position.lerp(at, 0.3); const l = Math.min(1, c.level); m.tea.visible = l > 0.02; m.tea.position.y = 0.013 + l * 0.104; m.tea.scale.setScalar(0.031 + l * 0.0215); (m.tea.material as THREE.MeshPhysicalMaterial).color.copy(TEA[c.tea]); });
    const shown = Math.max(1, 7 - Math.floor(s.tray.length * 0.6)); this.stack.forEach((c, i) => (c.visible = i < shown));
  }
  /** The thing in your hand follows your finger. The pot pours for as long as you hold it over a cup. */
  private carry(dt: number) {
    const s = this.shift!, pot = this.things.get('pot')!; this.ray.setFromCamera(this.ptr, this.world.camera); const o = this.group.getWorldPosition(v3(0, 0, 0)), lift = this.held?.k === 'cup' ? 0.1 : 0.2, q = this.ray.ray.intersectPlane(new THREE.Plane(v3(0, 1, 0), -(o.y + TOP + lift)), v3(0, 0, 0)), at = (q ?? v3(0, 0, -9)).sub(o); at.x = clamp(at.x, -1.05, 1.05); at.z = clamp(at.z, -0.6, 0.5); at.y = TOP + lift;
    const k = 1 - Math.exp(-dt * 20); let tilt = 0, flow = false; const pressed = !!this.down || !this.sticky;
    if (this.held?.k === 'pot') {
      const c = this.find((h) => h.k === 'cup', 1.5) as { cup: Cup } | null, m = c && this.cups.get(c.cup.id);
      if (m && pressed) {
        tilt = 0.62 + (1 - s.pot.cups / POT) * 0.4; this.potAt.copy(m.at).add(v3(0, 0.275, 0)).sub(lip(tilt));
        if (pot.position.distanceTo(this.potAt) < 0.03 && this.tilt > 0.5) { flow = true; this.pouring = c!.cup; const r = s.pour(c!.cup, dt); if (r === 'spill') { if ((this.spilling += dt) > 0.12) { this.spilling = 0; this.puddle(m.at.clone().setY(TOP + 0.012), 0.06); this.report.event({ k: 'spill' }); } } else if (r === 'dry') flow = false; if (s.pot.cups <= 0) { this.release(); this.report.tip('The pot is empty. Make more: water, leaves, milk.'); } }
      } else this.potAt.copy(at).add(v3(0.1, -0.02, 0));
      pot.position.lerp(this.potAt, k);
    } else if (this.held?.k === 'cup') this.cups.get(this.held.cup.id)?.g.position.lerp(at, k);
    else if (this.held?.k === 'sugar') { const spoon = this.things.get('spoon')!, c = this.find((h) => h.k === 'cup', 1.4) as { cup: Cup } | null; spoon.position.lerp(c ? this.cups.get(c.cup.id)!.at.clone().add(v3(0.02, 0.13, 0)) : at, k); if (this.spoonFull) this.sugarOn(spoon.position); }
    if (!flow) this.pouring = null; this.report.hold(flow); this.tilt += (tilt - this.tilt) * Math.min(1, dt * 9); const turn = tilt > 0 ? POUR_TURN : POT_TURN; pot.rotation.y += (turn - pot.rotation.y) * Math.min(1, dt * 12); pot.rotation.z = this.tilt;
    this.stream.visible = flow; if (flow && this.pouring) { const mouth = lip(this.tilt).add(pot.position), m = this.cups.get(this.pouring.id)!, end = m.at.y + 0.013 + Math.min(1, this.pouring.level) * 0.104; this.stream.position.set(m.at.x, mouth.y, m.at.z); this.stream.scale.set(1 + Math.sin(this.clock * 40) * 0.12, Math.max(0.02, mouth.y - end), 1); (this.stream.material as THREE.MeshPhysicalMaterial).color.copy(TEA[s.pot.tea]); }
    // Near the edge of a narrow screen the view follows your hand.
  }
  private sugarOn(p: V3) { if (this.bit.length) return; this.bits.count = 12; (this.bits.material as THREE.MeshStandardMaterial).color.set('#ffffff'); const m = new THREE.Matrix4(); for (let i = 0; i < 12; i++) this.bits.setMatrixAt(i, m.makeScale(1.4, 1.2, 1.4).setPosition(p.x - 0.026 + Math.cos(i * 2.4) * 0.004 * Math.sqrt(i), p.y + 0.03 + (12 - i) * 0.0006, p.z + 0.012 + Math.sin(i * 2.4) * 0.004 * Math.sqrt(i))); this.bits.instanceMatrix.needsUpdate = true; }
  private puddle(at: V3, r: number) { if (this.puddles.length > 8) return; const m = new THREE.Mesh(new THREE.CircleGeometry(r * (0.8 + Math.random() * 0.4), 24).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8a4d22', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.8 })); m.position.copy(at); m.position.x += (Math.random() - 0.5) * 0.08; m.position.y += this.puddles.length * 0.0004; m.scale.z = 0.7; m.receiveShadow = true; this.group.add(m); this.puddles.push(m); }
  private drift(dt: number, t: number) {
    // Steam from the pot and from every full cup.
    const s = this.shift, from: [V3, number][] = [[this.things.get('pot')!.position.clone().add(v3(0, 0.19, 0)), !s ? 0.4 : s.pot.cups ? 0.45 : s.pot.heat]]; if (s) for (const c of s.tray) if (c.level > 0.3) from.push([this.cups.get(c.id)!.g.position.clone().add(v3(0, 0.13, 0)), 0.35]);
    this.steam.forEach((p, i) => { const life = (t * 0.42 + i * 0.618) % 1, [o, k] = i < 9 || from.length < 2 ? from[0] : from[1 + (i % (from.length - 1))], big = i < 9 ? 1 : 0.4; p.position.set(o.x + Math.sin(i * 7 + t * 0.8) * 0.06 * big * (0.5 + life), o.y + life * 0.42 * (0.4 + big * 0.6), o.z + Math.cos(i * 5) * 0.06 * big); p.scale.setScalar((0.08 + life * 0.22) * (0.35 + big * 0.65)); (p.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.16 * k; });
    if (this.bit.length) { const m = new THREE.Matrix4(); this.bits.count = this.bit.length; this.bit.forEach((b, i) => { b.v.y -= dt * 2.4; b.p.addScaledVector(b.v, dt); b.life -= dt; m.makeScale(1, 1, 1).setPosition(b.p); this.bits.setMatrixAt(i, m); }); this.bits.instanceMatrix.needsUpdate = true; if (this.bit.every((b) => b.life <= 0)) { this.bit = []; this.bits.count = 0; } } else if (this.held?.k !== 'sugar') this.bits.count = 0;
  }

  /* ---------- customers ---------- */

  private arrive(g: Guest) { const a = new Actor(`g${g.id}`, this.looks[g.face % this.looks.length], false, 2); a.sprite.rotation.x = 0; a.dir = 'down'; if (g.gold) (a.sprite.material as THREE.MeshStandardMaterial).emissive.set('#5a3a00'); const from = g.id % 2 ? 1 : -1; const b: Body = { a, g, x: from * 3.4, z: -2.3, gone: false }; this.people.push(b); this.group.add(a.group); }
  private crowd(dt: number) {
    const line = this.shift!.line, sun = this.world.sunAt();
    for (const b of [...this.people]) {
      const i = line.indexOf(b.g); if (i < 0) b.gone = true; const [tx, tz] = b.gone ? [b.g.id % 2 ? -4 : 4, -2.3] : ([[this.slim ? 0.05 : 0.3, -1.4], [this.slim ? -0.6 : -0.75, -1.9], [1.35, -2], [-1.7, -2.4]] as [number, number][])[i] ?? [2, -2.2], dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz), step = Math.min(d, dt * 2.6);
      if (d > 0.01) { b.x += (dx / d) * step; b.z += (dz / d) * step; } const walk = d > 0.06; b.a.dir = walk ? (Math.abs(dx) > Math.abs(dz) * 0.8 ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up') : 'down'; b.a.frame(walk ? [1, 0, 3, 0][Math.floor(this.clock * 8) % 4] : 0);
      b.a.group.position.set(b.x, walk ? Math.abs(Math.sin(this.clock * 12)) * 0.025 : 0, b.z); b.a.shade.rotation.y = Math.atan2(sun.x, sun.z); if (b.gone && d < 0.2) { this.group.remove(b.a.group); b.a.tex.dispose(); this.people.splice(this.people.indexOf(b), 1); }
    }
  }
  /** Where to hang the speech bubble of the person in front. */
  bubble(): [number, number] | null { const b = this.front(); if (!b || Math.hypot(b.x - (this.slim ? 0.05 : 0.3), b.z + 1.4) > 0.35) return null; const p = this.project(v3(b.x, 1.72, b.z)); return [(p.x + 1) / 2, (1 - p.y) / 2]; }
  plate(): [number, number] { const p = this.project(PLATE.clone().add(v3(0.1, 0.17, -0.1))); return [(p.x + 1) / 2, (1 - p.y) / 2]; }

  /** Your eyes: over the counter, leaning a little towards your hand. */
  private paying = false;
  private frame(dt: number) {
    if (this.shift && this.world.camera.aspect < 0.95 !== this.slim) this.arrange(!this.slim);
    // Unless the screen is very wide, your eyes turn to the till by themselves when there is money to count, and back to the tray while you hold something.
    const paying = this.shift?.front?.stage === 'pay' && (this.slim || !this.held); if (paying !== this.paying) { this.paying = paying; this.panTo = paying ? 1 : 0; }
    const w = this.world, a = w.camera.aspect, o = this.group.getWorldPosition(v3(0, 0, 0)), narrow = clamp((1.45 - a) / 1), wide = this.slim ? 0.53 : clamp((2 - a) * 0.45, 0, 0.42); this.pan += (this.panTo - this.pan) * Math.min(1, dt * 7); const x = (this.eyeX = this.pan * wide), lean = this.held ? this.ptr.x * 0.03 : 0, breath = Math.sin(this.clock * 0.9) * 0.004;
    if (this.slim) { w.pose = { eye: o.clone().add(v3(x + lean, 1.89 + breath, 1.14)), look: o.clone().add(v3(x + lean * 1.5, 0.99, -0.22)), fov: 72 }; return; }
    w.pose = { eye: o.clone().add(v3(x + lean, 1.6 + breath + narrow * 0.12, 1.0 + narrow * 0.16)), look: o.clone().add(v3(x * 1.05 + lean * 2, 0.985, -0.42)), fov: 51 + narrow * 13 };
  }
}
