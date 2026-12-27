import * as THREE from 'three';
import { CAST } from '../game/cast';
import { ANIMALS, animalUrl, type AnimalId } from '../gfx/animals';
import { ITEMS, itemUrl } from '../gfx/items';
import { MOODS, portrait, SPRITE_H, SPRITE_W, spriteSheet, type Look } from '../gfx/sprites';
import { Kit } from '../world/kit';
import { PROPS, type Prop } from '../world/props';
import { REGIONS } from '../world/regions';
import { buildRoom, ROOMS, sizeOf } from '../world/rooms';
import { vehicle, VEHICLES, type Vehicle, type VehicleId } from '../world/vehicles';
import type { World } from '../world/world';
import { h } from './dom';

const TABS = ['Places', 'Rooms', 'People', 'Vehicles', 'Props', 'Things', 'Animals'] as const;
type Tab = (typeof TABS)[number];
const seen = new Map<string, string>();
const ICONS: Record<string, string> = { town: 'keys', city: 'laptop', junction: 'trainticket', highway: 'chai', 'ride-bus': 'busticket', 'ride-train': 'suitcase', yard: 'map' };
let last: Tab = 'Places';

/** A small second camera that takes one picture of each model. It lives only while the gallery is open. */
class Studio {
  private r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(26, 4 / 3, 0.1, 200);
  private jobs: { key: string; img: HTMLImageElement; make: () => THREE.Object3D; room?: number }[] = []; private timer = 0;
  constructor() {
    this.r.setSize(320, 240, false); const sun = new THREE.DirectionalLight('#fff3dc', 3.1); sun.position.set(-3, 6, 5); this.scene.add(sun, new THREE.HemisphereLight('#e8f0ff', '#b89a78', 1.7));
  }
  want(key: string, make: () => THREE.Object3D, room?: number) {
    const img = h('img', { alt: '', class: 'shot', width: 320, height: 240 }); const old = seen.get(key);
    if (old) img.src = old; else { this.jobs.push({ key, img, make, room }); this.next(); } return img;
  }
  clear() { this.jobs = []; }
  private next() { if (!this.timer && this.jobs.length) this.timer = window.setTimeout(() => { this.timer = 0; const j = this.jobs.shift(); if (j) this.take(j); this.next(); }, 16); }
  private take({ key, img, make, room }: (typeof this.jobs)[number]) {
    const g = make(); g.position.set(0, 0, 0); this.scene.add(g); g.updateMatrixWorld(true);
    if (room) { const [w, d] = sizeOf(room), s = Math.max(w * 1.02, d * 1.5); this.cam.position.set(w / 2, s * 1.06, d / 2 + s * 1.28); this.cam.lookAt(w / 2, 0.75, d / 2 + 0.1); }
    else { const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), far = Math.max(s.x * 1.05, s.y * 1.6, s.z * 1.5, 0.9) * 2.15 + s.z; this.cam.position.set(c.x + far * 0.36, c.y + far * 0.46, c.z + far * 0.84); this.cam.lookAt(c); }
    this.r.render(this.scene, this.cam); const url = this.r.domElement.toDataURL('image/png'); seen.set(key, url); img.src = url; this.scene.remove(g);
    if (!key.startsWith('v:')) g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
  dispose() { this.jobs = []; clearTimeout(this.timer); this.timer = 0; this.r.dispose(); this.r.forceContextLoss(); }
}

/** Every asset in the game, with its name. */
export function openGallery(stage: HTMLElement, visit: (place: string, room: number) => void, close: () => void) {
  const studio = new Studio(), grid = h('div', { class: 'shelf' }), tabs = h('div', { class: 'tabs', role: 'tablist' }), root = h('div', { class: 'over gallery' });
  const leave = () => { studio.dispose(); removeEventListener('keydown', esc); root.remove(); };
  const esc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; const top = root.querySelector('.over'); if (top) top.remove(); else { leave(); close(); } };
  const card = (pic: HTMLElement, name: string, id: string, about = '', onclick?: () => void) => h(onclick ? 'button' : 'div', { class: 'item', onclick }, pic, h('b', null, name), about ? h('span', null, about) : null, h('code', null, id));
  const heading = (t: string, n: number) => h('h3', null, t, h('small', null, ` ${n}`));
  const groups = <T extends { group: string }>(all: [string, T][], make: (id: string, v: T) => HTMLElement) => [...new Set(all.map(([, v]) => v.group))].flatMap((g) => { const l = all.filter(([, v]) => v.group === g); return [heading(g, l.length), ...l.map(([id, v]) => make(id, v))]; });
  const flat = (src: string, dots = false) => h('img', { alt: '', class: `shot pixel ${dots ? 'dots' : ''}`, src });
  const person = (id: string) => {
    const c = CAST[id], box = h('div', { class: 'box center person' }), sheet = spriteSheet(c.look as Look), src = sheet.image as HTMLCanvasElement;
    const walks = [0, 1, 2].map((row) => { const cv = h('canvas', { width: SPRITE_W, height: SPRITE_H, class: 'walk' }), x = cv.getContext('2d')!; let f = 0; const step = () => { if (!cv.isConnected && f) return; x.clearRect(0, 0, SPRITE_W, SPRITE_H); x.drawImage(src, (f % 4) * SPRITE_W, row * SPRITE_H, SPRITE_W, SPRITE_H, 0, 0, SPRITE_W, SPRITE_H); f++; setTimeout(step, 190); }; setTimeout(step, 0); return cv; }); sheet.dispose();
    const over = h('div', { class: 'over', onclick: (e: Event) => { if (e.target === over) over.remove(); } }, box);
    box.append(h('h2', null, c.name), h('code', null, id), h('div', { class: 'walks' }, ...walks), h('div', { class: 'moods' }, ...MOODS.map((m) => h('figure', null, h('img', { alt: '', src: portrait(c.look, m) }), h('figcaption', null, m)))), h('button', { class: 'btn gold', onclick: () => over.remove() }, 'Close'));
    root.append(over); box.querySelector('button')!.focus({ preventScroll: true });
  };
  const views: Record<Tab, () => HTMLElement[]> = {
    Places: () => REGIONS.map((r) => card(seen.has('p:' + r.id) ? h('img', { alt: '', class: 'shot', src: seen.get('p:' + r.id) }) : h('div', { class: `shot sky ${r.id}` }, h('img', { alt: '', src: itemUrl(ICONS[r.id]) })), r.name, r.id, r.about, () => { leave(); visit(r.id, 0); })),
    Rooms: () => Object.entries(ROOMS).map(([id, r]) => card(studio.want('r:' + id, () => buildRoom(+id), +id), r.name, `room ${id}`, '', () => { leave(); visit(+id === 153 ? 'highway' : +id === 204 ? 'junction' : +id > 100 && +id < 200 ? 'city' : 'town', +id); })),
    People: () => Object.entries(CAST).filter(([, c]) => c.look).map(([id, c]) => card(flat(portrait(c.look)), c.name, id, '', () => person(id))),
    Vehicles: () => groups(Object.entries(VEHICLES) as [string, Vehicle][], (id, v) => card(studio.want('v:' + id, () => vehicle(id as VehicleId)), v.name, id)),
    Props: () => groups(Object.entries(PROPS) as [string, Prop][], (id, p) => card(studio.want('o:' + id, () => { const g = new THREE.Group(), k = new Kit(); p.draw(k); k.flush(g); return g; }), p.name, id)),
    Things: () => groups(ITEMS.map((i) => [i.id, i] as [string, typeof i]), (id, i) => card(flat(itemUrl(id), true), i.name, id)),
    Animals: () => (Object.keys(ANIMALS) as AnimalId[]).map((id) => card(flat(animalUrl(id), true), ANIMALS[id].name, id)),
  };
  const show = (t: Tab) => {
    last = t; studio.clear(); grid.replaceChildren(...views[t]()); grid.scrollTop = 0;
    tabs.replaceChildren(...TABS.map((x) => h('button', { class: 'btn small', role: 'tab', 'aria-selected': String(x === t), onclick: () => { show(x); (tabs.children[TABS.indexOf(x)] as HTMLElement).focus(); } }, x)), h('button', { class: 'btn small red', onclick: () => { leave(); close(); } }, 'Back'));
  };
  root.append(h('div', { class: 'wall' }, h('h2', null, 'All the art'), tabs, grid)); stage.append(root); addEventListener('keydown', esc); show(last); (tabs.children[TABS.indexOf(last)] as HTMLElement).focus({ preventScroll: true });
}
/** Keeps a picture of a place you have been to, for its card. */
export function snap(world: World, id: string) { world.pipe.render(); const c = document.createElement('canvas'); c.width = 480; c.height = 300; const s = world.pipe.renderer.domElement, k = Math.max(480 / s.width, 300 / s.height); c.getContext('2d')!.drawImage(s, (480 - s.width * k) / 2, (300 - s.height * k) / 2, s.width * k, s.height * k); seen.set('p:' + id, c.toDataURL('image/jpeg', 0.8)); }

/** The bar you get while looking round a place: hour, weather, view, and the way back. */
export function visitBar(world: World, name: string, back: () => void) {
  const flip = (label: string, get: () => boolean, set: (v: boolean) => void) => { const b = h('button', { class: 'btn small', 'aria-pressed': String(get()), onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); b.blur(); } }, label); return b; };
  const w = world.weather, hour = h('input', { type: 'range', min: '4', max: '23', step: '0.1', value: String(world.hour), 'aria-label': 'Time of day', oninput: () => world.setHour(Number(hour.value), true) });
  return h('div', { class: 'visit' }, h('button', { class: 'btn small red', onclick: back }, 'All the art'), h('strong', null, name), h('label', null, 'Time', hour),
    flip('Far view', () => world.view === 'title', (v) => { world.view = v ? 'title' : 'walk'; world.cut(); }), flip('Rain', () => w.rain > 0, (v) => world.setWeather({ rain: v ? 1 : 0, wet: v ? 0.9 : 0.15 })), flip('Dust', () => w.dust > 0, (v) => world.setWeather({ dust: v ? 1 : 0, haze: v ? 0.9 : 0.25 })), flip('Fireworks', () => w.fireworks, (v) => world.setWeather({ fireworks: v })), flip('Decorations', () => w.festive, (v) => world.setWeather({ festive: v })));
}
