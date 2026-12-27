import * as THREE from 'three';
import { canvasTexture } from '../gfx/bake';
import { CITY_LAYERS } from '../gfx/citypaint';
import { clamp, fbm, hash, rng, smooth } from '../gfx/noise';
import { QUALITY, type Quality } from '../gfx/pipeline';
import { CROWD } from '../game/cast';
import { Region, spot, type Facade } from './region';
import type { Place } from './map';
import { PROPS } from './props';
import type { Spot, Tick } from './scape';
import { vehicle, type VehicleId } from './vehicles';

/** Change the city's name here and every board follows. */
export const CITY = { en: 'Mahanagar', hi: 'महानगर' };
const W = 56, H = 34, M = 14, SEA = 33.3;
const mod = (z: number) => ({ modern: true, wear: 0.05, signW: z });

export const CITY_PLACES: Place[] = [
  // the tall side of the avenue
  spot(101, 'Railway station', `${CITY.en.toUpperCase()} JUNCTION`, CITY.hi + ' जंक्शन', 1, 0, 7, 6, '#e8c9a0', '#a8453a', '#a8453a', 5, { to: 'junction', signColors: ['#f2c230', '#26262e', '#26262e'] }),
  spot(118, 'Sea View flats', 'SEA VIEW FLATS', undefined, 9, 0, 6, 6, '#f0d8b8', '#4d8f9c', '#2f6f7c', 8),
  spot(102, 'Office tower', 'TOWER ONE', 'ऑफिस', 17, 0, 6, 6, '#c9d3dc', '#5b7eb0', '#22304a', 9, mod(4)),
  spot(103, 'Shopping mall', 'SITARA MALL', undefined, 24, 0, 8, 6, '#f7f0f4', '#c4386a', '#c4386a', 6, mod(5)),
  spot(104, 'Cinema', 'CHITRA CINEMA', 'आज: चाय का राजा', 33, 0, 6, 6, '#f2b08a', '#8d2f4a', '#8d2f4a', 5),
  spot(115, 'Call centre', 'CALL CENTRE', 'WE ARE HIRING', 40, 0, 6, 6, '#d5d0e8', '#6a4fa8', '#4a3580', 7, mod(4)),
  spot(113, 'Paying guest rooms', 'PG ROOMS', 'खाना शामिल', 47, 0, 4, 6, '#c4e0c4', '#4d8b6a', '#2f6b4f', 5),
  // the low side, facing the market
  spot(106, 'Police station', 'POLICE', 'थाना', 1, 16, 5, 4, '#f3e2c0', '#8a4a34', '#1f3a6e', 2.0, { signColors: ['#1f3a6e', '#fff4dc', '#fff4dc', '#ffe08a'] }),
  spot(107, 'Phulera Bank, city branch', 'CITY BANK', 'शहर शाखा', 6, 16, 5, 4, '#f3ecd8', '#3d6bb0', '#2f5a9c', 2.0),
  spot(110, 'Post office', 'POST OFFICE', 'डाकघर', 11, 16, 4, 4, '#f6d9c0', '#b5302a', '#c4302a', 1.9),
  spot(108, 'Do Cup Cafe', 'DO CUP CAFE', undefined, 17, 16, 4, 4, '#caa37c', '#5a3a2a', '#3a2a22', 1.9, { awning: ['#2f6b4f', '#fff4dc'] }),
  spot(109, 'Bhojanalaya', 'BHOJANALAYA', 'शुद्ध शाकाहारी', 21, 16, 5, 4, '#ffd98f', '#c4483a', '#d9752a', 1.9, { awning: ['#e2521a', '#fff4dc'], wear: 0.6 }),
  spot(111, 'Jewellery shop', 'JEWELLERS', 'ज्वेलर्स', 26, 16, 5, 4, '#fbeed0', '#7a1f38', '#7a1f38', 2.0, { signColors: ['#7a1f38', '#f2c84a', '#ffe08a', '#fff4dc'] }),
  spot(112, 'Coaching centre', 'COACHING CLASSES', 'सरकारी नौकरी', 33, 16, 5, 4, '#dfe8c4', '#d9752a', '#2f6b4f', 2.0, { wear: 0.5 }),
  spot(116, 'Super Bazaar', 'SUPER BAZAAR', undefined, 38, 16, 5, 4, '#f4f8ee', '#3f9c4a', '#3f9c4a', 2.0, { modern: true, signW: 3.6 }),
  spot(117, 'Marriage hall', 'MARRIAGE HALL', 'शुभ विवाह', 43, 16, 5, 4, '#fbe0c8', '#c4386a', '#c4386a', 2.0),
  spot(114, 'Metro', 'METRO', 'मेट्रो', 48, 16, 3, 4, '#e2e7ec', '#c4386a', '#c4386a', 1.9, { modern: true, blind: true, signW: 2.2 }),
];
const FACADES: Record<number, Facade> = {
  101: { skin: 'plain', floors: 2, trim: '#c4583a' }, 118: { skin: 'mosaic', floors: 6, balcony: '#f7efe0', trim: '#4d8f9c' }, 102: { skin: 'glass', floors: 7, trim: '#dfe5ea' }, 103: { skin: 'mosaic', floors: 3, trim: '#c4386a', every: 1, clear: [25.6, 30.4] },
  104: { skin: 'plain', floors: 2, trim: '#8d2f4a', clear: [33.4, 38.6] }, 115: { skin: 'glass', floors: 5, trim: '#8f7fc4' }, 113: { skin: 'plain', floors: 3, balcony: '#4d8b6a', trim: '#4d8b6a' },
};

const inside = (x: number, z: number, x0: number, z0: number, x1: number, z1: number) => clamp(Math.min(x - x0, x1 - x, z - z0, z1 - z) * 4 + 0.5);
const height = (x: number, z: number) => {
  if (z > SEA - 0.5) return 0.06 - smooth(SEA - 0.5, SEA + 0.5, z) * 1.5;
  const road = smooth(7.9, 8.05, z) * (1 - smooth(12.95, 13.1, z));
  const soft = z > 24 && z < 30.6 && ((x > 1 && x < 15) || (x > 17 && x < 31)) ? (fbm(x * 0.6, z * 0.6, 5, 3) - 0.4) * 0.16 : 0;
  return 0.06 * (1 - road) + soft;
};
const splat = (x: number, z: number): [number, number, number, number] => {
  if (z > SEA) return [0, 0, 0.9, 0];
  if (z < -0.5) return [0, 0, 0.3, 0.6];
  const n = fbm(x * 0.7, z * 0.7, 9, 3), road = z > 8 && z < 13 ? 1 : 0;
  if (road) return [1, 0, 0, 0];
  if (z > 14.8 && z < 16) return [0, 0, 0.1 + n * 0.3, 0.9 - n * 0.3];
  const lane = inside(x, z, 15, 13, 17, 31) + inside(x, z, 31, 13, 33, 31);
  if (z >= 20 && z < 24) return [0, 1, 0, 0];
  if (z > 24 && z < 31 && lane < 0.5) { if (x < 15) return [0, inside(x, z, 6, 24, 8, 31) + inside(x, z, 0, 27, 15, 28.4), 0.1, 0.95]; if (x < 31) return [0, 0, 0.8 + n * 0.2, clamp(n * 2 - 1) * 0.6]; return [0, 0.25 + n * 0.3, 0.7, 0]; }
  return [0, lane > 0.5 ? 1 : 0, clamp(n - 0.62), 0];
};

export class City extends Region {
  private metro: THREE.Group[] = [];
  constructor(quality: Quality) {
    super('city', CITY.en, { w: W, h: H, margin: M, height, splat, layers: CITY_LAYERS }, CITY_PLACES);
    this.quality = quality; const q = QUALITY[quality]; this.start = [4, 7, 'down'];
    this.vista = { eye: [27, 9.5, 58], look: [27, 6.6, 6], fov: 30 };
    this.lens = (_x, z) => (z < 14.6 ? [16.4, 11.6, 1.75] : [12.6, 13.1, 0.55]);
    this.fill(0, 33, W, H); this.fill(51, 0, 55, 7); this.fill(0, 0, 1, 6); this.fill(55, 0, 56, 6);
    this.ground(q.ground, 8, 8, 6);
    this.waterSurface([[-M, SEA - 0.4, W + M, H + M]], q.reflect, q.every);
    for (const p of CITY_PLACES) if (FACADES[p.id]) this.tower(p, FACADES[p.id]); else this.building(p);
    this.dress(); this.avenue(); this.viaduct(); this.market(); this.park1(); this.site(); this.basti(); this.sea(); this.edges(); this.people();
    const trees: Spot[] = [];
    for (let i = 0; i < 11; i++) { const x = 2.5 + i * 5.1; if ((x > 14.6 && x < 17.4) || (x > 30.6 && x < 33.4) || x > 50) continue; trees.push({ x, z: 15.4, s: 0.72 + hash(i, 1) * 0.2, kind: i % 4 === 3 ? 2 : i % 2 }); this.fill(Math.floor(x), 15, Math.floor(x) + 1, 16); }
    for (const [x, z, s, kind] of [[2.4, 24.6, 1.2, 0], [5, 24.7, 1, 1], [9.6, 24.6, 1.15, 1], [13.4, 24.7, 1, 0], [1.8, 29.8, 1.1, 2], [13.6, 29.8, 1.05, 2], [35.4, 30.4, 0.8, 2], [48.5, 24.6, 1, 0], [21, 32.4, 0.95, 2], [28, 32.4, 1, 2], [42, 32.4, 0.95, 2], [49, 32.4, 1, 2]]) { trees.push({ x, z, s, kind }); this.fill(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
    this.forest(trees, quality);
    this.grass(quality === 'low' ? 160 : 620, (x, z) => (x > 0.6 && x < 14.4 && z > 24.2 && z < 30.6 && !(x > 5.8 && x < 8.2) && !(z > 26.7 && z < 28.6)) || (z > 14.9 && z < 15.9 && x > 0 && x < 50 && !(x > 14.8 && x < 17.2) && !(x > 30.8 && x < 33.2)));
    this.festival(); this.finish();
  }
  protected posters(p: Place, { film, chai, notice }: Record<'film' | 'chai' | 'notice', THREE.Material>, put: (m: THREE.Material, x: number, y: number, rot: number) => void) {
    if (p.id === 112) { put(chai, 33.7, 0.7, 0.05); put(chai, 37.3, 0.8, -0.06); } if (p.id === 109) put(film, 21.6, 0.7, 0.04); if (p.id === 110) put(notice, 14.4, 0.8, 0); if (p.id === 106) put(notice, 1.7, 0.8, 0.02);
  }

  /** Things only one building has. */
  private dress() {
    const k = this.kit, b = this.board.bind(this);
    // station: a clock tower
    k.box('plain', '#e8c9a0', 1.8, 8.4, 1.8, 4.5, 0, 4.6); k.box('plain', '#c4583a', 2, 0.2, 2, 4.5, 6.4, 4.6); k.cyl('glow', '#fff4c8', 0.62, 0.62, 0.06, 4.5, 7.3, 5.52, 20, Math.PI / 2); k.bar('plain', '#33363f', [4.5, 7.33, 5.57], [4.5, 7.8, 5.57], 0.05); k.bar('plain', '#33363f', [4.5, 7.33, 5.57], [4.82, 7.2, 5.57], 0.05); k.cyl('plain', '#a8453a', 1.3, 0.05, 1.4, 4.5, 8.5, 4.6, 4);
    // mall: a big screen that glows all day, and cut-out letters of light
    const s = canvasTexture(180, 96, (g, w, h) => { const v = g.createLinearGradient(0, 0, w, h); v.addColorStop(0, '#5a3f9c'); v.addColorStop(1, '#e2521a'); g.fillStyle = v; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe08a'; for (let i = 0; i < 26; i++) g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 3, 3); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 30px "Mukta", sans-serif'; g.fillText('MEGA SALE', w / 2, 40); g.font = '700 17px "Mukta", sans-serif'; g.fillText('Buy now, pay later', w / 2, 64); g.fillStyle = '#ffe08a'; g.font = '700 10px "Mukta", sans-serif'; g.fillText('*terms are very small', w / 2, 84); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshStandardMaterial({ map: s, emissive: '#fff', emissiveMap: s, roughness: 0.4 })); m.material.userData.day = 0.55; this.glow.push(m.material); m.position.set(28, 4.35, 6.06); this.group.add(m); k.box('metal', '#26262e', 4.6, 2.4, 0.14, 28, 3.15, 5.97);
    // cinema: a hand-painted film board
    const f = canvasTexture(200, 100, (g, w, h) => { const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#f2c230'); v.addColorStop(1, '#e2521a'); g.fillStyle = v; g.fillRect(0, 0, w, h); for (const [x, c, hair, r] of [[46, '#b57b4f', '#241814', 24], [104, '#a86f45', '#1a1414', 28], [160, '#c28d60', '#3a2a20', 20]] as const) { g.fillStyle = hair; g.beginPath(); g.arc(x, 44, r + 4, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, 50, r, 0, 7); g.fill(); g.fillStyle = hair; g.fillRect(x - r * 0.5, 46, 6, 4); g.fillRect(x + r * 0.2, 46, 6, 4); g.fillStyle = '#7a1f2b'; g.fillRect(x - 5, 60, 10, 3); } g.fillStyle = '#7a1f2b'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.font = '700 20px "Mukta", sans-serif'; g.fillText('पहली सैलरी', w / 2, h - 7); });
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshStandardMaterial({ map: f, emissive: '#fff', emissiveMap: f, emissiveIntensity: 0, roughness: 0.8 })); fm.position.set(36, 4.3, 6.04); this.glow.push(fm.material); this.group.add(fm); k.box('wood', '#5b3a26', 5, 2.6, 0.12, 36, 3.0, 5.96);
    for (let i = 0; i < 25; i++) for (const y of [2.98, 5.62]) k.ball('glow', i % 2 ? '#ffd23e' : '#fff4c8', 0.06, 33.55 + i * 0.204, y, 6.08);
    // names down the side, lit at night
    b(['T', 'O', 'W', 'E', 'R'], 17.6, 4.0, 6.05, 0.5, 2.6, ['#22304a', '#7fd0e0', '#bff4ff'], { lit: true, tilt: 0 }); b(['C', 'A', 'L', 'L'], 45.4, 3.6, 6.05, 0.5, 2.2, ['#4a3580', '#ff9ad0', '#ffd0ec'], { lit: true, tilt: 0 });
    for (const [x0, x1, y, c] of [[17.1, 22.9, 6.42, '#5fe0ff'], [24.1, 31.9, 6.36, '#ff5fa8'], [40.1, 45.9, 5.2, '#b07fff'], [47.1, 50.9, 6.38, '#5fff9a']] as const) k.box('glow', c, x1 - x0, 0.06, 0.06, (x0 + x1) / 2, y, 6.0);
  }

  private avenue() {
    const k = this.kit;
    for (let x = -M; x < W + M; x++) { const gap = (x >= 15 && x < 17) || (x >= 31 && x < 33); if (gap) continue; for (const z of [7.95, 13.05]) k.box('plain', x % 2 ? '#f2c84a' : '#4a4d57', 1, 0.13, 0.14, x + 0.5, 0, z); if (x % 4 === 0) this.kit.box('plain', '#f4efe2', 1.3, 0.012, 0.09, x, 0.004, 9.25).box('plain', '#f4efe2', 1.3, 0.012, 0.09, x, 0.004, 11.75); k.box('concrete', '#c4bcae', 0.96, 0.24, 0.2, x + 0.5, 0, 10.5); if (x % 2) k.ball('plain', x % 4 === 1 ? '#5f9a48' : '#d9698a', 0.16, x + 0.5, 0.32, 10.5); }
    for (let x = 0; x < W; x++) if (!((x >= 15 && x < 17) || (x >= 31 && x < 33))) this.fill(x, 10, x + 1, 11);
    const zebra = this.poster((g, w, h) => { for (let i = 0; i < 9; i++) for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) if (fbm(x / 6, (i * 14 + y) / 6, 33, 3) < 0.62) { g.fillStyle = 'rgba(250,246,232,.86)'; g.fillRect(x, 3 + i * 14 + y, 1, 1); } void h; }, 64, 128); zebra.alphaTest = 0.02;
    for (const x of [16, 32]) this.groundDecal(zebra, x, 10.5, 2, 5);
    for (const [x, z] of [[14.6, 7.6], [17.4, 13.5], [30.6, 7.6], [33.4, 13.5]] as const) this.prop('trafficlight', x, z, z > 10 ? Math.PI : 0);
    for (let i = 0; i < 9; i++) { const x = 3 + i * 6.2, first = i ? x : 1.3; this.lampPost(first, 7.7, 3.3, 0.6); this.lampPost(x + 3, 13.3, 3.3, -0.6); this.fill(Math.floor(first), 7, Math.floor(first) + 1, 8); this.fill(Math.floor(x + 3), 13, Math.floor(x + 3) + 1, 14); }
    this.prop('busshelter', 24.5, 14.35); this.prop('busshelter', 41, 14.35); this.prop('letterbox', 13.5, 14.4); this.prop('bench', 10.5, 14.4); this.prop('bench', 37.5, 14.4); this.prop('dustbin', 27.4, 14.4); this.prop('dustbin', 21.5, 6.6); this.prop('telescope', 29.5, 32.5, 0.4);
    this.prop('covers', 14.3, 6.55); this.prop('books', 38.9, 6.55); this.prop('coconut', 46.5, 6.6); this.prop('flowers', 8.4, 6.55);
    const right: VehicleId[] = ['taxi', 'auto', 'citybus', 'hatch', 'riderbike', 'suv', 'delivery', 'truck'], left: VehicleId[] = ['acbus', 'sedan', 'auto', 'delivery', 'police', 'van', 'taxi', 'tempo'], low = this.quality === 'low';
    const pick = (l: VehicleId[], n: number) => (low ? l.filter((_, i) => i % 2 === n) : l);
    this.lane(8.65, 1, pick(right, 0), 5.5, 3.4, [14.4, 30.4]); this.lane(9.85, 1, pick(['scooter', 'sedan', 'autogreen', 'ambulance', 'taxi', 'hatch', 'riderbike'], 1), 7, 4.4, [14.4, 30.4]);
    this.lane(11.15, -1, pick(['suv', 'riderbike', 'hatch', 'auto', 'statebus', 'delivery'], 0), 8, 4.6, [17.6, 33.6]); this.lane(12.3, -1, pick(left, 1), 5.5, 3.5, [17.6, 33.6]);
  }

  /** The metro runs above the east end and out over the water. */
  private viaduct() {
    const k = this.kit, x = 53, y = 3.5;
    for (const z of [-10, -3, 6.9, 14.4, 22, 29.5, 37, 44.5]) { k.cyl('concrete', '#c4bcae', 0.42, 0.42, y + 1.4, x, -1.4, z, 14); k.box('concrete', '#cfc6b8', 2.6, 0.4, 0.8, x, y - 0.4, z); if (z > 0 && z < H) this.fill(52, Math.floor(z), 54, Math.floor(z) + 1); }
    for (let i = 0; i < 9; i++) { const z = -11 + i * 7; k.box('concrete', '#d6cdbf', 2.9, 0.34, 6.94, x, y, z); for (const s of [-1.42, 1.42]) k.box('concrete', '#e2dacb', 0.12, 0.44, 6.94, x + s, y + 0.3, z); k.box('plain', '#c4386a', 0.02, 0.12, 6.9, x - 1.49, y + 0.5, z); for (const s of [-0.5, 0.5]) k.box('metal', '#8f98a5', 0.07, 0.07, 6.98, x + s, y + 0.34, z); }
    // the station: a platform beside the line, a roof, and stairs
    k.box('concrete', '#cfc6b8', 2.2, 0.3, 9, 50.4, y, 17.6); for (const z of [13.6, 21.6]) { k.cyl('concrete', '#c4bcae', 0.3, 0.3, y, 50.2, 0, z, 12); k.cyl('metal', '#dfe5ea', 0.07, 0.07, 1.9, 49.5, y + 0.3, z, 8); }
    k.cut('metal', '#c4386a', [[-1.3, 0], [-1.2, 0.3], [0, 0.62], [1.3, 0.5], [1.3, 0.42], [0, 0.52], [-1.12, 0.2], [-1.2, 0]], 8.6, 50.4, y + 2.1, 17.6, Math.PI / 2 * 0);
    this.board([`${CITY.en.toUpperCase()} EAST`], 50.4, y + 0.9, 22.16, 1.9, 0.4, ['#c4386a', '#fff4dc', '#fff4dc'], { lit: true, tilt: 0 });
    for (let i = 0; i < 3; i++) { const g = vehicle(i === 0 ? 'metrohead' : 'metro'); g.rotation.y = -Math.PI / 2; g.position.set(x, y + 0.38, 0); this.metro.push(g); this.group.add(g); }
  }

  private market() {
    const list = ['panipuri', 'fruit', 'juice', 'covers', 'flowers', 'chaistall', 'clothes', 'sugarcane', 'books', 'corn', 'icecream', 'coconut'] as const;
    let i = 0; for (let x = 2; x < 50; x += 3.6) { if ((x > 13.9 && x < 18.1) || (x > 29.9 && x < 34.1)) continue; this.prop(list[i++ % list.length], x, 23.45); }
    // strings of bulbs across the street
    for (let n = 0; n < 6; n++) { const x0 = 3 + n * 8, x1 = x0 + 6; let last: [number, number, number] | null = null; for (let j = 0; j <= 10; j++) { const u = j / 10, c: [number, number, number] = [x0 + (x1 - x0) * u, 2.7 - Math.sin(u * Math.PI) * 0.45, 21 + Math.sin(u * 3) * 0.6]; if (last) this.kit.bar('plain', '#2a2530', last, c, 0.015); if (j && j < 10) this.kit.ball('glow', ['#ffd98a', '#ff8a7a', '#8affc4', '#8ac4ff'][j % 4], 0.06, c[0], c[1] - 0.07, c[2]); last = c; } this.kit.cyl('metal', '#59616e', 0.04, 0.03, 2.75, x0, 0, 21, 6); this.kit.cyl('metal', '#59616e', 0.04, 0.03, 2.75, x1, 0, 21.1, 6); this.fill(x0, 21, x0 + 1, 22); this.fill(x1, 21, x1 + 1, 22); this.lamps.push(new THREE.Vector3((x0 + x1) / 2, 2.1, 21.2)); }
    this.park('auto', 15.1, 13.75); this.park('scooter', 10.6, 20.6, 1.4); this.park('bike', 30.4, 20.6, 1.7); this.park('delivery', 21.2, 20.6, 1.5); this.park('cyclerickshaw', 37.7, 20.65, 0.1); this.park('wedding', 45.6, 22.4); this.park('police', 2.8, 22.2); this.prop('parkedbikes', 42.6, 20.5);
    this.animal('cow', 30.6, 21.6, 1.2); this.animal('dog', 19.5, 22.4, 2); this.animal('dog', 47.4, 14.1, 1.6); this.animal('cat', 34.6, 22.6, 1);
  }

  private park1() {
    this.prop('fountain', 7, 27.6); this.prop('swing', 11.4, 26); this.prop('slide', 3.4, 26.1); this.prop('statue', 7, 24.8); this.prop('flowerbed', 4, 29.3); this.prop('flowerbed', 10.2, 29.3); this.prop('bench', 9.6, 28.6); this.prop('bench', 4.2, 28.5); this.prop('balloons', 13, 27.6);
    const k = this.kit; for (let x = 0; x < 15; x++) if (x < 6 || x > 7) { k.box('metal', '#3f8f5a', 1, 0.05, 0.05, x + 0.5, 0.5, 30.9); k.box('metal', '#3f8f5a', 1, 0.05, 0.05, x + 0.5, 0.24, 30.9); for (let i = 0; i < 4; i++) k.box('metal', '#3f8f5a', 0.03, 0.6, 0.03, x + 0.12 + i * 0.25, 0.03, 30.9); this.fill(x, 30, x + 1, 31); }
    for (const [x, z] of [[1.4, 27], [6, 30], [12.6, 28.8]]) this.lampPost(x, z, 1.9, 0.2);
    for (let i = 0; i < 5; i++) this.animal('pigeon', 6 + hash(i, 1) * 3, 29 + hash(i, 2) * 0.8, 0.5);
  }

  private site() {
    const k = this.kit, x0 = 18.4, z0 = 26.6;
    // the crane stands behind the towers: up close its arm would hide you
    k.at(39.5, 0, -1.6, 0.15, () => PROPS.crane.draw(k), 1.35);
    for (let f = 0; f < 2; f++) { const y = 0.1 + f * 1.0; k.box('concrete', '#cfc6b8', 6.6 - (f === 1 ? 2.2 : 0), 0.14, 3, x0 + 3.2 - (f === 1 ? 1.1 : 0), y + 0.92, z0 + 1.4); for (let i = 0; i < 4 - (f === 1 ? 1 : 0); i++) for (const d of [0.1, 2.7]) { k.box('concrete', '#c4bcae', 0.24, 0.94, 0.24, x0 + 0.2 + i * 2, y, z0 + d); if (f === 1) for (let r = 0; r < 4; r++) k.cyl('metal', '#8a4b2c', 0.015, 0.015, 0.7, x0 + 0.13 + i * 2 + (r % 2) * 0.14, y + 1, z0 + d - 0.07 + (r > 1 ? 0.14 : 0), 4); } }
    this.fill(18, 26, 26, 30); this.prop('rods', 21, 25.2); this.prop('scaffold', 27.8, 27); this.prop('mixer', 26.6, 29.2); this.prop('sand', 24.6, 25.2); this.prop('bricks', 18.4, 25.2); this.prop('cement', 28.4, 25.2); this.prop('pipes', 29.4, 29.4, 0.2); this.park('digger', 28.4, 30.2, 0.05);
    for (let i = 0; i < 6; i++) if (i !== 3) this.prop('hoarding', 18 + i * 2, 30.6);
    this.board(['COMING SOON', '3 BHK · EASY EMI'], 24.1, 1.0, 30.3, 2.4, 0.9, ['#f7f4ea', '#c4383a', '#c4383a'], { legs: true });
  }

  /** The settlement by the sea: tin, tarpaulin, water drums, and a dish on every roof. */
  private basti() {
    const k = this.kit, wall = ['#7fc4cc', '#f2b0a0', '#f2d88a', '#a8c48a', '#c4a8d9', '#e8c4a0'], roof = ['#3f7fd0', '#8f6a4a', '#7d8a94', '#3f7fd0', '#a8623c'];
    let n = 0;
    for (const z of [24.6, 28.9]) for (let x = 34; x < 50; x += 2.7) {
      const w = 2, d = 1.7, h = 1 + hash(n, 1) * 0.25, cx = x + 1; if (n === 4) { n++; continue; }
      k.box('plain', wall[n % 6], w, h, d, cx, 0, z + 0.8); k.box('metal', roof[n % 5], w + 0.4, 0.07, d + 0.5, cx, h + 0.04, z + 0.86, (hash(n, 2) - 0.5) * 0.08, 0.07); k.box('wood', ['#3f8fb8', '#6d4127', '#c4583a'][n % 3], 0.46, 0.84, 0.05, cx - 0.4, 0, z + 1.66); this.windows.push({ x: cx + 0.42, y: 0.66, z: z + 1.66, face: 0, w: 0.5, h: 0.42, id: hash(n, 5) });
      if (n % 3 === 0 && z < 26) { k.box('plain', wall[(n + 2) % 6], w * 0.7, 0.8, d * 0.7, cx - 0.2, h + 0.1, z + 0.7); k.box('metal', '#8f959e', w * 0.8, 0.06, d * 0.86, cx - 0.2, h + 0.94, z + 0.74); }
      if (n % 2) k.cyl('metal', '#d9dde2', 0.03, 0.24, 0.09, cx + 0.6, h + 0.3, z + 0.7, 11, 0.9); else for (let i = 0; i < 4; i++) k.ball('concrete', '#8d8a84', 0.09, cx - 0.6 + i * 0.4, h + 0.16, z + 0.8 + (i % 2) * 0.4);
      k.cyl('plain', ['#2f5a9c', '#26262e', '#3f8f5a'][n % 3], 0.2, 0.2, 0.52, cx + 0.86, 0.04, z + 1.9, 11); if (n % 2) { const c = ['#d9485f', '#f0c04a', '#f4efe2', '#3f8fb8']; k.bar('plain', '#3a3438', [cx - 0.9, 1.0, z + 2.1], [cx + 0.7, 1.0, z + 2.1], 0.015); for (let i = 0; i < 4; i++) k.box('plain', c[(i + n) % 4], 0.26, 0.4, 0.02, cx - 0.7 + i * 0.36, 0.58, z + 2.1); }
      this.fill(Math.floor(x), Math.floor(z), Math.ceil(x + w), Math.floor(z) + 2); n++;
    }
    this.prop('watertap', 45.8, 25.8); this.animal('goat', 41, 27.6, 1.4); this.animal('hen', 37.4, 30.6, 1.2); this.animal('hen', 38.6, 27.7, 0.8); this.animal('cat', 48.4, 30.6, 0.8);
  }

  private sea() {
    const k = this.kit;
    for (let x = -M; x < W + M; x += 1) k.box('concrete', x % 2 ? '#d6cdbf' : '#cfc6b8', 1, 0.42, 0.34, x + 0.5, 0, 33.05);
    for (let x = -M; x < W + M; x += 2.3) k.at(x, -0.5, 34 + hash(Math.floor(x * 10), 3) * 0.6, hash(Math.floor(x * 10), 4) * 6, () => { for (let a = 0; a < 3; a++) k.bar('concrete', '#a9a59c', [0, 0.3, 0], [Math.cos(a * 2.1) * 0.55, 0, Math.sin(a * 2.1) * 0.55], 0.3); k.bar('concrete', '#b9b5ac', [0, 0.3, 0], [0, 0.85, 0], 0.3); });
    for (let i = 0; i < 6; i++) { const x = 4 + i * 9; this.lampPost(x, 32.7, 2.6, -0.4); this.fill(x, 32, x + 1, 33); if (x < 50) this.prop('bench', x + 4, 32.5); }
    this.prop('corn', 11.6, 32.5); this.prop('icecream', 25.5, 32.5); this.prop('chaistall', 38.5, 32.4); this.prop('balloons', 46.6, 32.5);
    for (const [x, z, id] of [[8, 39, 'boat'], [22, 42, 'boatred'], [34, 38.5, 'boat'], [45, 43, 'boatred']] as const) { const g = vehicle(id); g.position.set(x, -0.42, z); g.rotation.y = hash(x, z) * 0.8 - 0.4; this.group.add(g); this.floats.push(g); }
  }
  private floats: THREE.Group[] = [];

  /** Rough buildings past the edges, so the city never seems to stop. */
  private edges() {
    this.skyline(-13, 51, -4.6, 6, 13, 3); this.skyline(55, 69, -4.6, 6, 12, 8);
    this.skyline(-13.6, -0.6, 3.2, 4, 7, 5); this.skyline(56.4, 69, 3.2, 4, 7, 6); this.skyline(-13.6, -0.8, 17.6, 1.6, 2.1, 7); this.skyline(56.6, 69, 17.6, 1.6, 2.1, 9); this.skyline(-13.6, -0.8, 26, 1.4, 2.4, 11); this.skyline(56.6, 69, 26, 1.4, 2.4, 12);
  }
  private people() {
    const n = this.quality === 'low' ? 6 : 15, r = rng(88), rows = [6.75, 13.8, 20.9, 22.2, 31.7];
    for (let i = 0; i < n; i++) { const z = rows[i % 5] + (r() - 0.5) * 0.3, a = 1 + r() * 30; this.stroll(CROWD[i % CROWD.length], a, a + 8 + r() * 12, z, 1 + r() * 0.7); }
  }
  private festival() {
    const flags = canvasTexture(128, 20, (g) => { for (let i = 0; i < 10; i++) { g.fillStyle = ['#e23b4e', '#f3b61f', '#2f9e8f', '#e2571e', '#4a78d0'][i % 5]; g.beginPath(); g.moveTo(i * 12.8, 0); g.lineTo(i * 12.8 + 11, 0); g.lineTo(i * 12.8 + 5.5, 16); g.fill(); } });
    const mat = new THREE.MeshStandardMaterial({ map: flags, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    for (let i = 0; i < 12; i++) { const g = new THREE.PlaneGeometry(4, 0.4, 12, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) - Math.cos((p.getX(j) / 4) * Math.PI) * 0.3); const m = new THREE.Mesh(g, mat); m.position.set(3 + i * 4.1, 2.8, 20.3 + (i % 2) * 0.5); m.castShadow = true; this.festive.add(m); }
  }

  update(t: Tick) {
    super.update(t);
    // The metro slows down, waits at the platform, and goes on over the sea.
    const T = 34, u = t.time % T, stop = 24.5, z = u < 9 ? -46 + (stop + 46) * (1 - (1 - u / 9) ** 2) : u < 15 ? stop : stop + ((u - 15) ** 2) * 0.5;
    this.metro.forEach((g, i) => { g.position.z = z - i * 5.1; g.visible = g.position.z > -13 && g.position.z < 56; });
    this.floats.forEach((g, i) => { g.position.y = -0.42 + Math.sin(t.time * 1.1 + i) * 0.05; g.rotation.x = Math.sin(t.time * 0.8 + i * 2) * 0.05; });
  }
}
