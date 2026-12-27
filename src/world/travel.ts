import * as THREE from 'three';
import { ANIMALS } from '../gfx/animals';
import { CITY_LAYERS, LAND_LAYERS, STATION_LAYERS } from '../gfx/citypaint';
import { clamp, fbm, hash, rng, smooth } from '../gfx/noise';
import { QUALITY, type Quality } from '../gfx/pipeline';
import { CROWD, MORE_CAST } from '../game/cast';
import { ITEMS, itemTexture } from '../gfx/items';
import { CITY } from './city';
import type { Place } from './map';
import { PROPS, type PropId } from './props';
import { ANIMAL_IDS, Region, spot } from './region';
import type { Spot, Tick } from './scape';
import { vehicle, VEHICLES, type Vehicle, type VehicleId } from './vehicles';

type Four = [number, number, number, number];
const box = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, soft = 4) => clamp(Math.min(x - x0, x1 - x, z - z0, z1 - z) * soft + 0.5);

/* ==================== the railway junction ==================== */

const JW = 46, JH = 20;
export const JUNCTION_PLACES: Place[] = [
  spot(204, 'Waiting room', 'WAITING ROOM', 'प्रतीक्षालय', 15, 9, 5, 3, '#f0d8a4', '#a8453a', '#a8453a', 1.7),
  spot(152, 'Way into the city', `${CITY.en.toUpperCase()} JUNCTION`, CITY.hi, 2, 9, 8, 4, '#e8c9a0', '#a8453a', '#8d3a30', 2.3, { to: 'city', signColors: ['#f2c230', '#26262e', '#26262e', '#26262e'] }),
];
const jh = (x: number, z: number) => 0.34 * smooth(6.55, 6.62, z) * (1 - smooth(12.9, 13.15, z)) + (z > 14 ? (fbm(x * 0.6, z * 0.6, 4, 3) - 0.4) * 0.06 : 0);
const js = (x: number, z: number): Four => {
  const n = fbm(x * 0.6, z * 0.6, 14, 3);
  if (z < 6.6 && z > -0.6) return [0, 0, 0.92, 0]; if (z >= 6.6 && z < 13) return [0, 0, 0, 1];
  return z > 13 && z < 17.4 && x > -2 && x < 48 ? [0.85, 0, 0, 0] : [clamp(n * 1.4 - 0.4), 0, 0, 0];
};
/** Trains come in, wait, and leave. The platform is raised, and you can walk along all of it. */
export class Junction extends Region {
  private trains: { cars: THREE.Group[]; z: number; way: 1 | -1; stop: number; T: number; off: number }[] = [];
  constructor(quality: Quality) {
    super('junction', 'Railway junction', { w: JW, h: JH, margin: 14, height: jh, splat: js, layers: STATION_LAYERS }, JUNCTION_PLACES);
    this.quality = quality; const q = QUALITY[quality], k = this.kit; this.start = [12, 10, 'down'];
    this.vista = { eye: [21, 7.4, 23], look: [22, 1.7, 5.5], fov: 34 }; this.lens = () => [14.6, 12, 0.9];
    this.fill(0, 0, JW, 7); this.ground(q.ground, 8, 8, 5); this.building(JUNCTION_PLACES[0]); this.building(JUNCTION_PLACES[1]);
    // tracks, sleepers, the overhead line
    for (const z of [5.5, 3.1, 0.9]) { for (let i = 0; i < 12; i++) for (const s of [-0.52, 0.52]) k.box('metal', '#9a8d84', 6.3, 0.09, 0.07, -13 + i * 6.3, 0.07, z + s); for (let x = -14; x < 60; x += 0.62) k.box('concrete', '#8f867a', 0.24, 0.08, 1.6, x, 0.01, z); }
    for (let x = -10; x < 58; x += 8) { for (const z of [4.3]) { k.cyl('metal', '#8f98a5', 0.07, 0.05, 3.6, x, 0, z, 7); k.bar('metal', '#8f98a5', [x, 3.5, 2.6], [x, 3.5, 6.1], 0.06); for (const w of [5.5, 3.1]) k.bar('metal', '#8f98a5', [x, 3.5, w], [x, 3.02, w], 0.04); } }
    for (const z of [5.5, 3.1]) { k.bar('plain', '#33363f', [-14, 3.02, z], [60, 3.02, z], 0.02); k.bar('plain', '#33363f', [-14, 3.4, z], [60, 3.4, z], 0.02); }
    // platform edge, yellow line, shelter roofs that stay off the walking line
    for (let x = -14; x < 60; x += 1) { k.box('concrete', '#c9c0ae', 0.98, 0.38, 0.3, x + 0.5, 0, 6.62); k.box('plain', '#f2c230', 0.98, 0.012, 0.16, x + 0.5, 0.345, 7.05); k.box('concrete', '#b9b0a0', 1, 0.36, 0.14, x + 0.5, 0, 13.02); }
    for (let i = 0; i < 6; i++) { const x = 13.5 + i * 6; if (i) { k.cyl('metal', '#a8453a', 0.08, 0.08, 2.4, x, 0.34, 11.6, 8); for (let a = -2; a <= 2; a++) k.cut('metal', '#a8453a', [[-1.2, 0.34], [0, 0], [1.2, 0.34], [1.2, 0.42], [0, 0.1], [-1.2, 0.42]], 0.09, x + a * 0.55, 2.6, 11.7, Math.PI / 2, 0); for (const [z, h] of [[10.5, 2.98], [12.9, 2.98], [11.7, 2.64]]) k.box('metal', '#a8453a', 2.5, 0.07, 0.07, x, h, z); k.ball('glow', '#fff0c8', 0.1, x, 2.5, 11.4); this.fill(Math.floor(x), 11, Math.floor(x) + 1, 12); } }
    const y = 0.34, B = (x: number, l: string[], w = 2.4) => { this.board(l, x, y + 1.5, 7.9, w, 0.72, ['#f2c230', '#26262e', '#26262e'], { legs: false, tilt: 0 }); for (const s of [-w / 2 + 0.2, w / 2 - 0.2]) k.cyl('metal', '#59616e', 0.045, 0.045, 1.5, x + s, y, 7.86, 6); };
    B(27.5, [CITY.hi, CITY.en.toUpperCase()]); this.fill(26, 7, 29, 8); this.board(['2'], 38, y + 1.6, 9.2, 0.6, 0.6, ['#22304a', '#ffe08a', '#ffe08a'], { lit: true, tilt: 0 }); k.cyl('metal', '#59616e', 0.045, 0.045, 1.6, 38, y, 9.16, 6); this.fill(38, 9, 39, 10);
    this.board(['12:40  PHULERA  EXP', '13:05  LOCAL  LATE'], 23.2, y + 1.36, 10.2, 2.5, 0.66, ['#1c1c22', '#59616e', '#ffb545'], { lit: true, tilt: 0, day: 0.7 }); for (const s of [22.2, 24.2]) k.cyl('metal', '#59616e', 0.045, 0.045, 1.4, s, y, 10.16, 6); this.fill(22, 10, 25, 11);
    for (const [id, x, z] of [['platformbench', 14.2, 11.2], ['platformbench', 21, 11.4], ['platformbench', 31.4, 9.4], ['platformbench', 40, 11.3], ['watertap', 27.2, 11.6], ['scale', 34.5, 9.4], ['chaistall', 30.5, 11.5], ['books', 36.4, 11.6], ['trolley', 24.8, 8.6], ['luggage', 10.5, 10.4], ['luggage', 33.2, 8.4], ['dustbin', 43.4, 9.4], ['signal', 45.2, 7.4], ['platformbench', 43, 11.4], ['shrine', 1, 15.4], ['juice', 24, 14.1], ['panipuri', 31, 14.1], ['bench', 20, 14.1], ['dustbin', 21.6, 14.1], ['transformer', 45, 14.6], ['parkedbikes', 37, 14.2], ['fruit', 16.6, 14.1]] as [PropId, number, number][]) this.prop(id, x, z);
    for (const [id, x] of [['auto', 5], ['autogreen', 7.4], ['taxi', 10.2], ['erickshaw', 13], ['taxi', 26.4], ['statebus', 41]] as [VehicleId, number][]) this.park(id, x, id === 'statebus' ? 16.4 : 17.1);
    for (const x of [12.5, 28.5, 42.4]) { this.lampPost(x, 8.4, 2.6, 0.4); this.fill(Math.floor(x), 8, Math.floor(x) + 1, 9); } for (const x of [3, 14, 24, 34]) { this.lampPost(x, 13.7, 2.4, -0.4); this.fill(x, 13, x + 1, 14); }
    // yard to platform: a slope through the gap at x 10-19, fence elsewhere
    for (let x = 0; x < JW; x++) if (x < 10 || x > 19) { if (x > 10) k.box('metal', '#4f8f9c', 1, 0.05, 0.04, x + 0.5, y + 0.5, 12.85).box('metal', '#4f8f9c', 1, 0.05, 0.04, x + 0.5, y + 0.2, 12.85); if (x > 19) for (let i = 0; i < 3; i++) k.box('metal', '#4f8f9c', 0.03, 0.56, 0.03, x + 0.2 + i * 0.33, y, 12.85); if (x > 19) this.fill(x, 12, x + 1, 13); }
    this.skyline(-14, 60, -6, 3, 8, 21);
    const red = quality === 'low' ? 3 : 5; this.train(['loco', ...Array.from({ length: red }, (_, i): VehicleId => (i === red - 1 ? 'coachred' : 'coach'))], 5.5, 1, 30, 46, 0); this.train(['loco', 'coachred', 'coachred', 'coachred'], 3.1, -1, 16, 37, 14);
    const still = ['coach', 'coach', 'coachred'] as VehicleId[]; still.forEach((id, i) => { const v = VEHICLES[id] as Vehicle; k.at(26 + i * 5.5, 0.08, 0.9, 0, () => v.draw(k, v.color)); });
    const trees: Spot[] = []; for (let x = -13; x < 59; x += 1.7) { trees.push({ x: x + hash(x, 1), z: 19 + hash(x, 2) * 5, s: 0.9 + hash(x, 3) * 0.5, kind: hash(x, 4) > 0.8 ? 2 : hash(x, 5) > 0.5 ? 1 : 0 }); } this.fill(0, 18, JW, JH); this.forest(trees, quality);
    this.grass(quality === 'low' ? 100 : 420, (x, z) => z > 17.6);
    for (let i = 0; i < 4; i++) this.animal('pigeon', 18 + i * 1.1, 9.7 + hash(i, 3) * 0.7, 0.7); this.animal('dog', 35, 10.4, 2.5); this.animal('monkey', 14, 7.6, 0.8); this.animal('cow', 34, 15.6, 2);
    const looks = quality === 'low' ? 4 : 9; for (let i = 0; i < looks; i++) this.stroll(CROWD[(i * 3) % CROWD.length], 11 + i * 3, 19 + i * 3, i % 3 === 2 ? 15.2 + (i % 2) * 0.5 : 8.7 + (i % 2) * 1.6, 1.2); this.stroll(MORE_CAST.porter.look, 11, 40, 9.9, 1.8);
    this.finish();
  }
  private train(ids: VehicleId[], z: number, way: 1 | -1, stop: number, T: number, off: number) { const cars = ids.map((id) => { const g = vehicle(id); g.rotation.y = way > 0 ? 0 : Math.PI; g.position.set(-99, 0.08, z); this.group.add(g); return g; }); this.trains.push({ cars, z, way, stop, T, off }); }
  update(t: Tick) {
    super.update(t);
    for (const n of this.trains) {
      const u = (t.time + n.off + n.T * 0.28) % n.T, far = 62, x = u < 10 ? n.stop - n.way * far * (1 - u / 10) ** 2 : u < n.T - 14 ? n.stop : n.stop + n.way * 0.42 * (u - n.T + 14) ** 2; let d = 0;
      n.cars.forEach((g, i) => { g.position.x = x - n.way * d; d += i ? 5.5 : 4.7; g.visible = g.position.x > -22 && g.position.x < 68; });
    }
  }
}

/* ==================== the highway and the dhaba ==================== */

const HW = 48, HH = 22;
export const HIGHWAY_PLACES: Place[] = [
  spot(153, 'Highway dhaba', 'SHER-E-HIGHWAY DHABA', 'गरम खाना · 24 घंटे', 5, 9, 8, 4, '#f8c98a', '#c4483a', '#b5583a', 2.1, { kind: 'tin', awning: ['#c4383a', '#fff4dc'], wear: 0.6, signColors: ['#c4383a', '#f2c84a', '#fff4dc', '#ffe08a'] }),
  spot(154, 'Tyre shop', 'PUNCTURE', 'पंचर', 16, 9, 3, 3, '#a9c4cf', '#4f6a7a', '#4f6a7a', 1.8, { kind: 'tin', blind: true, wear: 0.9, signColors: ['#f2c230', '#26262e', '#26262e', '#a3262a'] }),
  spot(155, 'Petrol pump office', 'FUEL', undefined, 31, 9, 4, 3, '#eef2f4', '#2f8f7a', '#2f8f7a', 1.9, { modern: true, signW: 2 }),
];
const road = (z: number) => smooth(1.6, 1.75, z) * (1 - smooth(7.25, 7.4, z));
export class Highway extends Region {
  constructor(quality: Quality) {
    super('highway', 'Highway and dhaba', {
      w: HW, h: HH, margin: 16, layers: LAND_LAYERS, height: (x, z) => 0.1 * road(z) + (z < 1.4 || z > 7.6 ? (fbm(x * 0.5, z * 0.5, 6, 3) - 0.4) * 0.14 : 0),
      splat: (x, z) => { const n = fbm(x * 0.6, z * 0.6, 24, 3); if (z > 1.6 && z < 7.4) return [0, 1, 0, 0]; if (z < 0.6) return [0, 0, 0, z < -1 || n > 0.4 ? 1 : 0.3]; const y = box(x, z, 1, 7.6, 46, 19.4, 0.8); return [clamp(y * (0.62 + n * 0.7)), z > 7 && z < 9.4 && ((x > 22 && x < 25) || (x > 37 && x < 40)) ? 1 : box(x, z, 24, 11, 40, 17), 0, 0]; },
    }, HIGHWAY_PLACES);
    this.quality = quality; const q = QUALITY[quality], k = this.kit; this.start = [9, 13, 'down']; this.vista = { eye: [17, 7, 27.5], look: [18, 1.7, 7], fov: 34 }; this.lens = (_x, z) => (z < 9 ? [14, 12.2, 0.8] : [12.6, 13.1, 0.55]);
    this.ground(q.ground, 8, 8, 5); HIGHWAY_PLACES.forEach((p) => this.building(p)); this.fill(0, 0, HW, 2);
    for (let x = -16; x < HW + 16; x += 1) { if (x % 3 === 0) k.box('plain', '#f4efe2', 1.4, 0.012, 0.09, x, 0.104, 3.05).box('plain', '#f4efe2', 1.4, 0.012, 0.09, x, 0.104, 5.95); k.box('concrete', '#cfc6b8', 0.98, 0.34, 0.3, x + 0.5, 0.06, 4.5); k.box('plain', x % 2 ? '#26262e' : '#f2c230', 0.98, 0.1, 0.31, x + 0.5, 0.2, 4.5); k.box('metal', '#aeb6be', 1.02, 0.16, 0.05, x + 0.5, 0.36, 1.35); if (x % 2) k.box('metal', '#8f98a5', 0.06, 0.4, 0.06, x + 0.5, 0, 1.32); }
    for (let x = 0; x < HW; x++) this.fill(x, 4, x + 1, 5);
    // the toll plaza
    for (const z of [1.7, 4.5, 7.3]) this.prop('tollbooth', 43, z); for (const z of [1.4, 7.6]) for (const x of [41.8, 44.2]) k.cyl('metal', '#dfe5ea', 0.09, 0.09, 3, x, 0, z, 8); k.box('metal', '#2f5a9c', 3.4, 0.3, 7.4, 43, 3, 4.5); this.board(['TOLL PLAZA · टोल'], 43, 3.02, 8.24, 3, 0.5, ['#2f5a9c', '#fff4dc', '#fff4dc'], { lit: true, tilt: 0 });
    // road signs
    const sign = (x: number, l: string[]) => { for (const z of [1.2]) for (const s of [-1.1, 1.1]) k.cyl('metal', '#8f98a5', 0.06, 0.06, 2.2, x + s, 0, z, 7); this.board(l, x, 2.0, 1.2, 2.9, 1.0, ['#1f7a4a', '#fff4dc', '#fff4dc'], { tilt: 0 }); }; sign(15, [`${CITY.en}  112`, 'Phulera  38']); sign(33, ['टोल  1 km', 'Toll ahead']);
    // dhaba yard
    for (const [id, x, z, r] of [['tandoor', 4, 13.6, 0], ['charpai', 3, 15.6, 0], ['charpai', 3, 17.4, 0], ['charpai', 6, 17.6, 0], ['dhabatable', 7, 15.4, 0], ['dhabatable', 11.8, 15.4, 0], ['dhabatable', 11.8, 17.6, 0], ['handpump', 14.6, 13.4, 0], ['milestone', 21, 8.2, 0], ['bench', 20.4, 13.4, 0], ['coconut', 22, 9.2, 0], ['petrolpump', 28, 13.6, 0], ['petrolpump', 34.4, 13.6, 0], ['haystack', 45, 15.4, 0], ['shrine', 42, 13.6, 0], ['generator', 36.4, 10.4, 0], ['tower', 46.4, 11, 0], ['cone', 24.4, 9, 0], ['dustbin', 14.4, 9.4, 0]] as [PropId, number, number, number][]) this.prop(id, x, z, r);
    for (let i = 0; i < 9; i++) k.ring('plain', '#26242c', 0.27, 0.1, 19.6 + (i % 2) * 0.1, 0.12 + (i % 5) * 0.17, 10.2 + Math.floor(i / 5) * 0.7, 0, Math.PI / 2); this.fill(19, 9, 20, 12);
    // pump canopy
    for (const x of [27, 35.4]) k.cyl('metal', '#eef2f4', 0.12, 0.12, 2.5, x, 0, 12.6, 9); k.box('plain', '#fbfaf4', 10.6, 0.24, 2.3, 31.2, 2.5, 12.5); k.box('plain', '#2f8f7a', 10.64, 0.1, 2.34, 31.2, 2.58, 12.5); k.box('glow', '#fff4d8', 9.8, 0.02, 1.4, 31.2, 2.48, 12.5); this.lamps.push(new THREE.Vector3(29, 2.2, 13), new THREE.Vector3(34, 2.2, 13));
    this.park('truck', 24.8, 17.6); this.park('truck', 17.2, 16.9, 0, '#3f8f7a'); this.park('riderbike', 31, 13.7); this.park('hatch', 38.2, 14.6); this.park('tanker', 40.4, 17.6); this.park('tractor', 33.4, 17.9); this.park('bike', 2.2, 13.4, 1.3); this.park('scooter', 15, 11, 1.4);
    // bulbs over the tables, drying clothes on the back wall
    let last: [number, number, number] | null = null; for (let j = 0; j <= 16; j++) { const c: [number, number, number] = [3 + j * 0.65, 2.4 - Math.abs(Math.sin((j / 8) * Math.PI)) * 0.35, 14.4]; if (last) k.bar('plain', '#2a2530', last, c, 0.015); k.ball('glow', ['#ffd98a', '#ff8a7a', '#8affc4', '#8ac4ff'][j % 4], 0.07, c[0], c[1] - 0.08, c[2]); last = c; } for (const x of [3, 13.4]) { k.cyl('wood', '#80583a', 0.05, 0.04, 2.5, x, 0, 14.4, 6); this.fill(Math.floor(x), 14, Math.floor(x) + 1, 15); } this.lamps.push(new THREE.Vector3(6, 2, 14.6), new THREE.Vector3(11, 2, 14.6));
    for (let x = 1; x < HW; x += 8) { if (Math.abs(x - 41) < 4) continue; this.lampPost(x, 7.75, 3.2, -0.5); this.fill(x, 7, x + 1, 8); }
    // mustard in flower behind the road, and power lines
    for (let i = 0; i < (quality === 'low' ? 260 : 800); i++) { const x = -15 + hash(i, 1) * (HW + 30), z = -9 + hash(i, 2) * 9.4; k.box('plain', ['#f2cf3a', '#f7df5a', '#e2b82a'][i % 3], 0.24, 0.1, 0.18, x, 0.34 + hash(i, 3) * 0.1, z, hash(i, 4) * 3); k.box('plain', '#5f9a3a', 0.05, 0.34, 0.05, x, 0, z); }
    for (let i = 0; i < 4; i++) k.at(-10 + i * 21, 0, -6.4, 0, () => PROPS.pylon.draw(k)); for (const y of [4.1, 5, 5.9]) for (const z of [-7.6, -5.2]) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const a = -10 + i * 21, Y = (u: number) => y - Math.sin(u * Math.PI) * 0.7; k.bar('plain', '#33363f', [a + j * 3.5, Y(j / 6), z], [a + (j + 1) * 3.5, Y((j + 1) / 6), z], 0.02); }
    k.at(8, 0, -3.4, 0, () => PROPS.scarecrow.draw(k)); k.at(27, 0, -4, 0, () => PROPS.hut.draw(k)); k.at(52, 0, -5, 0, () => PROPS.chimney.draw(k));
    this.lane(2.35, 1, ['truck', 'sedan', 'statebus', 'riderbike', 'vegtruck', 'suv'], 9, 5.4); this.lane(3.75, 1, ['suv', 'taxi', 'ambulance', 'tempo'], 14, 7.4); this.lane(5.25, -1, ['sedan', 'sleeperbus', 'hatch', 'wedding'], 14, 7.6); this.lane(6.65, -1, ['truck', 'tractor', 'auto', 'tanker', 'riderbike', 'tempo'], 8, 5);
    const trees: Spot[] = []; for (let x = -15; x < HW + 15; x += 1.6) trees.push({ x: x + hash(x, 1), z: 20.6 + hash(x, 2) * 5, s: 0.95 + hash(x, 3) * 0.5, kind: hash(x, 5) > 0.5 ? 1 : 0 }); for (let i = 0; i < 9; i++) trees.push({ x: -12 + i * 8.4, z: -10.5 - hash(i, 3) * 3, s: 1.4, kind: i % 2 }); trees.push({ x: 1.4, z: 11.5, s: 1.2, kind: 0 }, { x: 45.6, z: 18.6, s: 1.1, kind: 1 }); this.fill(1, 11, 2, 12); this.fill(45, 18, 46, 19); this.fill(0, 20, HW, HH); this.forest(trees, quality);
    this.grass(quality === 'low' ? 150 : 600, (x, z) => z > 18.8 || (z > 0.3 && z < 1.2) || x < 1);
    this.animal('buffalo', 40, 15.8, 1); this.animal('dog', 9.4, 16.6, 1.6); this.animal('hen', 5, 14.6, 1.2); this.animal('hen', 15.6, 14.8, 1.2); this.animal('camel', 22, 0.4, 5); this.animal('goat', 44.6, 12.4, 0.6);
    this.stroll(MORE_CAST.waiter.look, 5, 13, 14.7, 1.6); this.stroll(MORE_CAST.trucker.look, 17, 27, 15.2, 1); if (quality !== 'low') this.stroll(MORE_CAST.student.look, 24, 38, 16, 1.1);
    this.finish();
  }
}

/* ==================== the journey ==================== */

const L = 160, RW = L, RH = 24, RM = 44;
const wave = (x: number, z: number, f: number) => Math.sin((x / L) * 6.28318 * f + z * 0.21) + 0.6 * Math.sin((x / L) * 6.28318 * (f * 2 + 1) - z * 0.13);
/** The river lies at x 46 to 56, all the way across. */
const at = (x: number) => ((x % L) + L) % L, river = (x: number, z: number) => Math.abs(at(x) - 51 + Math.sin(z * 0.16) * 1.6) - 4.6;
const dry = (x: number) => smooth(98, 106, at(x)) * (1 - smooth(128, 136, at(x)));
const rh = (x: number, z: number) => {
  const r = river(x, z), way = smooth(1.6, 2.6, z) * (1 - smooth(12.6, 13.6, z)), far = smooth(-2, -26, z);
  let y = (wave(x, z, 5) * 0.09 + 0.05) * (1 - way) + far * (1.6 + wave(x, z, 3) * 1.1) + far * dry(x) * (3 + wave(x, z, 6) * 1.3);
  y = y * smooth(0.4, 5, r) + 0.12 * way * smooth(0.2, 0.8, r); return y - (1 - smooth(-0.6, 0.6, r)) * 1.3;
};
const rs = (x: number, z: number): Four => {
  const a = at(x), r = river(x, z), n = 0.5 + wave(x, z * 3, 9) * 0.16; if (r < 0.9) return [0.95, 0, 0, 0];
  if (z > 8.6 && z < 12) return [0, 1, 0, 0]; if (z > 3.2 && z < 6.4) return [0, 0, 0.95, 0]; if (z > 2.4 && z < 12.8) return [0.5 + n * 0.3, 0, 0, 0];
  const d = dry(x); if (d > 0.05) return [d * (0.6 + n * 0.5), 0, 0, 0];
  const field = a < 40 || (a > 60 && a < 98); return [field && Math.abs(((z + 40) % 7) - 3.5) < 0.35 ? 0.9 : 0, 0, 0, field && z < 1.6 && z > -17 ? 0.95 : field && z > 14 ? 0.95 : 0];
};
/** You ride past the land instead of walking through it. The land joins up with itself, so the trip can last as long as the talk does. */
export class Ride extends Region {
  private me: { g: THREE.Group; dx: number }[] = []; private other: { g: THREE.Group; x: number; v: number }[] = []; private x = 6; private speed: number; private laneZ: number;
  constructor(quality: Quality, public by: 'bus' | 'train') {
    super(`ride-${by}`, by === 'bus' ? 'Journey by bus' : 'Journey by train', { w: RW, h: RH, margin: RM, height: rh, splat: rs, layers: LAND_LAYERS, loop: L }, []);
    this.quality = quality; const k = this.kit, low = quality === 'low'; this.start = [6, 16, 'right']; this.fill(0, 0, RW, RH);
    this.speed = by === 'bus' ? 7.5 : 10.5; this.laneZ = by === 'bus' ? 11.1 : 4.8;
    this.ground(low ? 1 : 1.6, 4, 12, 4); this.waterSurface([[45, -RM, 57, RH + 20], [45 + L, -RM, 57 + L, RH + 20]].filter((r) => r[0] < L + RM) as Four[], QUALITY[quality].reflect, QUALITY[quality].every);
    /** Draws a thing at x, and again one lap away if you could see it from the other end. */
    const put = (x: number, z: number, draw: () => void, ry = 0, s = 1) => { for (const o of [-L, 0, L]) if (x + o > -RM && x + o < L + RM) k.at(x + o, rh(x, z), z, ry, draw, s); };
    const prop = (id: PropId, x: number, z: number, ry = 0, s = 1) => put(x, z, () => PROPS[id].draw(k), ry, s), car = (id: VehicleId, x: number, z: number, ry = 0, c?: string) => put(x, z, () => { const v = VEHICLES[id] as Vehicle; v.draw(k, c ?? v.color); }, ry);
    for (let x = 0; x < L; x += 2) put(x, 0, () => { k.box('plain', '#f4efe2', 1, 0.012, 0.09, 0, 0.13 - rh(x, 0), 10.3); });
    for (const z of [4.8]) for (let x = 0; x < L; x += 1) put(x, 0, () => { const y = 0.1 - rh(x, 0); k.box('concrete', '#8f867a', 0.3, 0.08, 1.7, 0, y, z).box('concrete', '#8f867a', 0.3, 0.08, 1.7, 0.5, y, z); for (const s of [-0.52, 0.52]) k.box('metal', '#9a8d84', 1.02, 0.09, 0.08, 0.25, y + 0.07, z + s); });
    for (let x = 4; x < L; x += 8) put(x, 0, () => { const y = 0.1 - rh(x, 0); k.cyl('metal', '#8f98a5', 0.07, 0.05, 3.5, 0, y, 3.3, 7); k.bar('metal', '#8f98a5', [0, y + 3.3, 3.3], [0, y + 3.1, 5], 0.05); k.bar('plain', '#33363f', [-4, y + 3.0, 4.8], [4, y + 3.0, 4.8], 0.02); });
    // two bridges over the river: iron for the train, stone for the road
    put(51, 0, () => { const y = -rh(51, 0); k.box('metal', '#8a4b3a', 13, 0.24, 2.4, 0, y - 0.12, 4.8); for (const z of [3.6, 6.0]) for (let i = 0; i < 6; i++) { const a = -6 + i * 2, t = z < 5 ? 2.1 : 1.0; k.bar('metal', '#a8583f', [a, y, z], [a + 1, y + t, z], 0.12); k.bar('metal', '#a8583f', [a + 1, y + t, z], [a + 2, y, z], 0.12); if (i < 5) k.bar('metal', '#a8583f', [a + 1, y + t, z], [a + 3, y + t, z], 0.12); } k.box('concrete', '#c4bcae', 13, 0.3, 4, 0, y - 0.18, 10.3); for (const z of [8.4, 12.2]) for (let i = 0; i < 13; i++) k.box('plain', i % 2 ? '#fbf8ec' : '#26262e', 0.96, 0.34, 0.16, -6 + i, y + 0.1, z); for (const a of [-3.4, 0, 3.4]) { k.box('concrete', '#b5ab9b', 0.8, 1.6, 4, a, y - 1.6, 10.3); k.box('concrete', '#a59b8c', 0.8, 1.6, 2, a, y - 1.6, 4.8); } });
    for (const [x, z, id] of [[50, 16.5, 'boat'], [52.5, -3, 'boatred'], [49.4, -9, 'boat']] as const) for (const o of [0, L]) if (x + o < L + RM) { const g = vehicle(id); g.position.set(x + o, -0.42, z); g.rotation.y = 0.5 + z * 0.1; this.group.add(g); }
    // 0 to 40: rice, coconut palms and a village
    prop('hut', 14, -1); prop('hut', 18.6, -2.6, 0.2); prop('hut', 24, -0.8, -0.1); prop('well', 21, 0.6); prop('haystack', 27.4, -1); prop('haystack', 11, -2.4); prop('handpump', 16.4, 1); prop('shrine', 31, 0.2); prop('charpai', 23.4, 1.2); prop('scarecrow', 6, -5); prop('scarecrow', 36, 15.6); car('tractor', 34, 1); prop('milestone', 20, 13);
    // 60 to 98: mustard, wind turbines, pylons
    for (let i = 0; i < (low ? 420 : 1500); i++) { const x = 60 + hash(i, 1) * 38, z = hash(i, 2) > 0.24 ? -14 + hash(i, 3) * 15 : 14 + hash(i, 3) * 4; put(x, z, () => { k.box('plain', ['#f2cf3a', '#f7df5a', '#e2b82a'][i % 3], 0.3, 0.12, 0.22, 0, 0.4, 0, hash(i, 4) * 3); k.box('plain', '#5f9a3a', 0.05, 0.42, 0.05, 0, 0, 0); }); }
    for (const [x, z] of [[66, -19], [76, -23], [87, -18], [95, -24]]) put(x, z, () => { k.cyl('plain', '#eef2f4', 0.24, 0.1, 8, 0, 0, 0, 12); k.box('plain', '#dfe5ea', 0.34, 0.34, 0.8, 0, 7.9, 0); });
    const blades = (x: number, z: number) => { for (const o of [-L, 0, L]) if (x + o > -RM && x + o < L + RM) { const g = new THREE.Group(), kk = this.kit; void kk; const m = new THREE.MeshStandardMaterial({ color: '#f7f9fa', roughness: 0.6 }); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.05).translate(0, 1.6, 0), m); b.rotation.z = i * 2.094; b.castShadow = true; g.add(b); } g.position.set(x + o, rh(x, z) + 8.05, z + 0.5); this.spinning.push(g); this.group.add(g); } }; for (const [x, z] of [[66, -19], [76, -23], [87, -18], [95, -24]]) blades(x, z);
    for (let i = 0; i < 5; i++) prop('pylon', 62 + i * 9, -9.5); prop('hut', 72, -5.6); car('tractor', 80, -2.4, 0.1, '#3f7fb8'); prop('tower', 92, -4);
    // 98 to 136: dry hills, rocks, camels and a temple on top
    for (let i = 0; i < 70; i++) { const x = 100 + hash(i, 5) * 34, z = hash(i, 6) > 0.3 ? -22 + hash(i, 7) * 23 : 14 + hash(i, 7) * 6; put(x, z, () => { k.add('concrete', new THREE.DodecahedronGeometry(0.3 + hash(i, 8) * 0.7, 0), ['#c9a07a', '#b98a64', '#a97a58'][i % 3], new THREE.Matrix4().makeScale(1.2, 0.75, 1)); }, hash(i, 9) * 6); }
    prop('shrine', 116, -17, 0, 1.7); for (let i = 0; i < 9; i++) put(116, -15 + i * 1.1, () => k.box('concrete', '#e2d2b4', 1.2, 0.2, 0.7, 0, 0, 0)); prop('charpai', 124, 0.4); prop('hut', 127, -1.4);
    // 136 to 160: the edge of a town
    prop('chimney', 141, -9); prop('chimney', 147, -14, 0, 1.2); prop('tower', 155, -3); prop('petrolpump', 143, 0.6); prop('chaistall', 150, 0.8); prop('fruit', 153, 0.8); prop('busshelter', 146, 14.4, Math.PI); prop('bricks', 137, 0.2);
    for (let i = 0; i < 9; i++) { const x = 138 + (i % 5) * 4.6 + hash(i, 3), z = i < 5 ? -3.4 : -7.6, w = 2.6, h = 1.8 + hash(i, 4) * 1.8, c = ['#f2b0a0', '#a9cfd0', '#f2d88a', '#d8ecc4', '#e8c4a0'][i % 5]; put(x, z, () => { k.box('plain', c, w, h, 2.4, 0, 0, 0); k.box('plain', '#a8623c', w + 0.2, 0.16, 2.6, 0, h, 0); k.cyl('plain', '#26262e', 0.32, 0.32, 0.5, 0.6, h + 0.1, 0, 11); k.box('wood', '#3d5c86', 0.5, 1, 0.05, -0.5, 0, 1.2); }); for (const o of [-L, 0]) if (x + o > -RM) for (let y = 0.95; y < h - 0.3; y += 1.1) this.windows.push({ x: x + o + 0.5, y: y + rh(x, z), z: z + 1.21, face: 0, w: 0.6, h: 0.6, id: hash(i, y * 9) }); }
    for (let i = 0; i < 26; i++) { const x = 3 + i * 6.1; if (Math.abs(x - 51) < 8) continue; put(x, 13.1, () => { k.cyl('plain', '#b9b2a4', 0.07, 0.05, 3, 0, 0, 0, 6); k.box('metal', '#59616e', 0.9, 0.06, 0.06, 0, 2.7, 0); }); }
    // trees: palms by the rice, round trees by the road, thorn bushes in the hills
    const trees: Spot[] = [], add = (x: number, z: number, s: number, kind: number) => { if (river(x, z) < 1) return; for (const o of [-L, 0, L]) if (x + o > -RM && x + o < L + RM) trees.push({ x: x + o, z, s, kind }); };
    for (let i = 0; i < (low ? 130 : 300); i++) { const x = hash(i, 11) * L, z = i % 5 === 0 ? 15.5 + hash(i, 12) * 5 : -3 - hash(i, 12) ** 0.7 * 30, d = dry(x), kind = x < 46 && hash(i, 13) > 0.45 ? 2 : hash(i, 14) > 0.5 ? 1 : 0; if (z > -9 && x > 60 && x < 98) continue; if (d > 0.4 && hash(i, 15) > 0.3) continue; if (i % 5 === 0 && kind !== 2 && hash(i, 16) > 0.35) continue; add(x, i % 5 ? z : z + 1.5, (d > 0.4 ? 0.6 : i % 5 ? 1 : 0.5) * (0.9 + hash(i, 17) * 0.6), kind); }
    this.forest(trees, quality);
    const sky = this.board; sky.call(this, [`${CITY.hi} · ${CITY.en}`, 'Welcome · स्वागत'], 140, 2.1 + rh(140, 7.6), 7.6, 3, 1, ['#1f7a4a', '#fff4dc', '#fff4dc'], { tilt: 0, legs: true });
    for (const [id, x, z] of [['buffalo', 30, 0.6], ['buffalo', 33, -5], ['cow', 8, 0.8], ['goat', 19.5, 1.4], ['egret', 40, -1], ['egret', 42.6, 1], ['egret', 38, 15], ['camel', 108, 0.6], ['camel', 112, -1], ['camel', 104, -5], ['goat', 120, 0.8], ['goat', 122, -0.6], ['cow', 70, 1], ['dog', 151, 1.8], ['cow', 156, 1.4]] as const) for (const o of [-L, 0, L]) if (x + o > -RM && x + o < L + RM) this.animal(id, x + o, z, 0.8);
    // your vehicle, and others on the way
    if (by === 'bus') this.me.push({ g: vehicle('statebus'), dx: 0 }); else ['loco', 'coach', 'coach', 'coachred', 'coachred'].forEach((id, i) => this.me.push({ g: vehicle(id as VehicleId), dx: 8 - (i ? 4.7 + (i - 1) * 5.5 : 0) })); for (const m of this.me) this.group.add(m.g);
    for (const [id, x, v] of (by === 'bus' ? [['truck', 40, -5], ['sedan', 90, -8], ['riderbike', 60, -6.5], ['tractor', 130, -3], ['vegtruck', 14, -5.6]] : [['truck', 30, 6], ['statebus', 70, 7], ['tempo', 104, 6], ['riderbike', 140, 7.4]]) as [VehicleId, number, number][]) { const g = vehicle(id); g.rotation.y = v > 0 ? 0 : Math.PI; g.position.z = v > 0 ? 11.1 : 9.5; this.group.add(g); this.other.push({ g, x, v }); }
    this.vista = { eye: [30, 5.4, 25], look: [27, 1.6, 4], fov: 36 };
    this.finish();
  }
  update(t: Tick) {
    super.update(t); this.x = at(this.x + this.speed * t.dt); const x = this.x, see = (v: number) => { let d = at(v - x); if (d > L / 2) d -= L; return x + d; };
    for (const m of this.me) m.g.position.set(x + m.dx, 0.13 + Math.abs(Math.sin(t.time * 9 + m.dx)) * 0.015, this.laneZ);
    for (const o of this.other) { o.x += o.v * t.dt; o.g.position.x = see(at(o.x)); o.g.position.y = 0.13; }
    const s = Math.sin(t.time * 0.13), z = this.by === 'bus' ? 26.4 : 24.4;
    t.pose = { eye: new THREE.Vector3(x + 1 + s * 1.4, 5.2 + s * 0.5, z), look: new THREE.Vector3(x + 1.6, 1.9, 5), fov: 33 };
  }
}

/* ==================== the show yard ==================== */

const YW = 46, YH = 58;
/** Every vehicle, prop, animal and small thing, set out in rows with its name beside it. */
export class Yard extends Region {
  constructor(quality: Quality) {
    super('yard', 'Show yard', { w: YW, h: YH, margin: 12, layers: CITY_LAYERS, height: () => 0, splat: (x, z) => (x < 0 || z < 0 || x > YW || z > YH ? [0, 0, 0, 1] : z % 5 > 2.6 && z % 5 < 4.4 ? [0, 0, 0, 0] : [0, 0.95, 0, 0]) }, []);
    this.quality = quality; this.start = [2, 3, 'right']; this.vista = { eye: [20, 9, 26], look: [20, 0.6, 9], fov: 36 };
    this.ground(1, 6, 6, 7);
    const tag = (text: string, x: number, z: number) => this.board([text], x, 0.02, z, Math.min(2.7, 0.5 + text.length * 0.12), 0.3, ['#fff7e4', '#a3262a', '#2b1d1a'], { tilt: -0.7 });
    let x = 3, row = 1.5; const next = (w: number) => { if (x + w > YW - 1) { x = 3; row += 5; } const c = x + w / 2; x += w; return c; };
    for (const [id, v] of Object.entries(VEHICLES) as [VehicleId, Vehicle][]) { const w = Math.max(2.9, v.len + 0.8), c = next(w); this.park(id, c, row); tag(v.name, c, row + 1.2); }
    x = 99; for (const [id, p] of Object.entries(PROPS) as [PropId, { name: string; size?: number }][]) { const c = next(Math.max(2.9, (p.size ?? 1) + 1)); this.prop(id, c, row); tag(p.name, c, row + 1.2); }
    x = 99; for (const id of ANIMAL_IDS) { const c = next(2.9); this.animal(id, c, row, 0); this.fill(Math.floor(c), Math.floor(row), Math.floor(c) + 1, Math.floor(row) + 1); tag(ANIMALS[id].name, c, row + 1.2); }
    x = 99; ITEMS.forEach((it, i) => { const c = next(1.62); if (i % 1 === 0) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: itemTexture(it.id), alphaTest: 0.5, roughness: 0.8 })); s.position.set(c, 0.86, row); s.rotation.x = -0.4; s.castShadow = true; this.group.add(s); this.kit.box('wood', '#9b683f', 0.8, 0.34, 0.5, c, 0, row); this.fill(Math.floor(c), Math.floor(row), Math.floor(c) + 1, Math.floor(row) + 1); } });
    for (let z = 3.5; z < YH; z += 10) for (const a of [0.6, YW - 0.6]) this.lampPost(a, z, 2.6, a < 5 ? 0.4 : -0.4);
    const trees: Spot[] = [], r = rng(7); for (let i = 0; i < 160; i++) { const side = i % 4, u = r(); trees.push(side === 0 ? { x: -1.5 - r() * 9, z: u * (YH + 12) - 6, s: 1 + r() * 0.4, kind: i % 3 } : side === 1 ? { x: YW + 1.5 + r() * 9, z: u * (YH + 12) - 6, s: 1 + r() * 0.4, kind: i % 3 } : { x: u * (YW + 16) - 8, z: side === 2 ? -2 - r() * 8 : YH + 1.5 + r() * 8, s: 1 + r() * 0.4, kind: i % 3 }); }
    this.forest(trees, quality); this.finish();
  }
}
