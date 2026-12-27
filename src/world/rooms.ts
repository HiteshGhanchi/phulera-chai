import * as THREE from 'three';
import { bake, canvasTexture, pbr, PX } from '../gfx/bake';
import { floorTiles, wall } from '../gfx/paint';
import { hash } from '../gfx/noise';
import { Kit } from './kit';
import type { Pt } from './map';
import { fixture, scenery } from './furniture';

export const ORIGIN = new THREE.Vector3(200, 0, 0);

export interface Room {
  name: string; /** What rushes past outside, for rooms that travel. */ view?: 'fields' | 'city' | 'tunnel'; tall?: number;
  rows: string[]; paint: string; band: string; wear: number; floor: [string, string, number]; wallArt: [number, string, string, string?][];
}
/**
 * Rooms are drawn with letters. The town's are 10 x 8 squares; the others can be any size, with one E in the last row.
 * C counter  X desk with computer  D desk  B bed  H hospital bed  S shelf  F files  h chair  N bench
 * M sewing machine  Y cycle  K stove  P plant  q rope post  T trunk  R printer  E way out  . floor
 * More letters, for the city and the journey, are listed in furniture.ts.
 */
export const ROOMS: Record<number, Room> = {
  1: { name: 'Hostel room', rows: ['BB.SD..SBB', 'BB..h...BB', '..........', 'BB......T.', 'BB........', '.T......DD', '........h.', '.....E....'], paint: '#a9cfd0', band: '#4d8b93', wear: 0.9, floor: ['#b9a68e', '#a8947c', 16], wallArt: [[2.4, '#e8b23a', 'मेला'], [6.2, '#d9695a', 'CRICKET']] },
  2: { name: 'Polytechnic classroom', rows: ['..D....S.P', '..........', '.NN.NN.NN.', '..........', '.NN.NN.NN.', '..........', '..........', '.....E....'], paint: '#f3e3b4', band: '#b5483f', wear: 0.6, floor: ['#c9b79a', '#bca98b', 16], wallArt: [[5, '#24483c', 'OHM: V = I R', 'board']] },
  3: { name: 'Town bank', rows: ['F.FF..FS.P', '..........', 'CCCCCCCC..', '..........', '.q..q..q..', 'h........h', 'h........h', '.....E....'], paint: '#f3ecd8', band: '#3d6bb0', wear: 0.4, floor: ['#dcd3c2', '#a9b7c4', 16], wallArt: [[4.7, '#2f5a9c', 'NEXT PLEASE', 'wide']] },
  4: { name: 'Cyber cafe', rows: ['X.X.X.X.RS', 'h.h.h.h...', '..........', 'X.X.X.X...', 'h.h.h.h.C.', '........C.', 'P.........', '.....E....'], paint: '#d8ecc4', band: '#3b8c66', wear: 0.8, floor: ['#c8c4b6', '#8fa99a', 16], wallArt: [[2.6, '#f7d23e', 'PRINT ₹20'], [6.2, '#e8b23a', 'GAMES']] },
  6: { name: 'Home', rows: ['BB.K......', 'BB........', '..........', '..........', '..........', '..........', '..........', '.....E....'], paint: '#f6dba4', band: '#3f8f9c', wear: 0.95, floor: ['#b86f4c', '#a86040', 16], wallArt: [[3, '#c4383a', 'कैलेंडर'], [6.5, '#8fb7c9', 'photo', 'photo']] },
  8: { name: 'Your office', rows: ['SSF..F.S.P', '..........', 'X..X..X...', 'h..h..h...', '......CCCC', '..........', 'P........h', '.....E....'], paint: '#e8edf0', band: '#5b7eb0', wear: 0.1, floor: ['#cfd6dc', '#c2cad1', 32], wallArt: [[4, '#22304a', 'NIRMAAN'], [8.65, '#fbf8ec', 'SAFETY']] },
  9: { name: 'Rented room', rows: ['BB.S..D..P', 'BB....h...', '..........', '..........', 'T.......D.', '........h.', '..........', '.....E....'], paint: '#f6dccb', band: '#a85a90', wear: 0.35, floor: ['#d9b08c', '#cba07b', 16], wallArt: [[4.7, '#5aa9a0', 'केरल'], [7.4, '#c4383a', 'OM']] },
  12: { name: 'Hospital', rows: ['H.H.H.H.SP', 'H.H.H.H...', '..........', '..........', '..CCCC....', '..........', 'hhh....hhh', '.....E....'], paint: '#eef6f0', band: '#69a88f', wear: 0.5, floor: ['#dfe7e2', '#cfdcd6', 16], wallArt: [[4, '#fbf8ec', 'शांति रखें'], [6.7, '#69a88f', 'DESK']] },

  /* ---------- the city ---------- */
  102: { name: 'Open office', rows: ['XXX.XXX.XXX.wP', 'jjj.jjj.jjj...', '..............', 'XXX.XXX.XXX.LL', 'jjj.jjj.jjj...', '..............', 'P...........R.', '......E.......'], paint: '#e6ebf0', band: '#3f72bc', wear: 0, floor: ['#b9c4d0', '#aeb9c6', 32], wallArt: [[2, '#fbf8ec', 'TARGET 100', 'board2'], [6, '#22304a', 'NO SHORTCUTS', 'wide'], [9.4, '#f3c23c', 'TEAM']] },
  103: { name: 'Phone showroom', rows: ['SS.VV.GGG.SS', '............', 'GG...GG...GG', '............', 'GG...GG...GG', '............', 'P.....CCC..P', '.....E......'], paint: '#f7f4ff', band: '#5a3f9c', wear: 0, floor: ['#e6e4ee', '#dcd9e8', 32], wallArt: [[7.2, '#5a3f9c', 'NEW PHONES', 'wide']] },
  104: { name: 'Cinema hall', rows: ['............', '............', 'ssssss.sssss', '............', 'ssssss.sssss', '............', 'ssssss.sssss', '......E.....'], paint: '#5a2438', band: '#2c1322', wear: 0.1, tall: 3.4, floor: ['#6a2f40', '#5d2838', 16], wallArt: [[6, '#dfe9f4', 'film', 'screen']] },
  106: { name: 'Police station', rows: ['F.X.X.F.ZZZ', '..j.j...ZZZ', '...........', 'CCCCCCC....', '...........', 'NNN...NNN..', '..........P', '.....E.....'], paint: '#f1ead6', band: '#8a4a34', wear: 0.35, floor: ['#cfc4ae', '#bfb39a', 16], wallArt: [[4.1, '#1f3a6e', 'POLICE', 'wide'], [1.7, '#fbf8ec', 'REPORT']] },
  107: { name: 'City bank branch', rows: ['F.X.X.X.ll', '..j.j.j.ll', '..........', 'CCCCCCCC..', '..........', '.q..q..q..', 'LL..P...LL', '.....E....'], paint: '#eef2f7', band: '#2f5a9c', wear: 0.05, floor: ['#d5dbe2', '#c7cfd8', 32], wallArt: [[4.6, '#22304a', 'TOKEN 42', 'wide']] },
  108: { name: 'Cafe', rows: ['kkkk.SVV..P', '...........', 'CCCCC......', '.......oOo.', '..oOo......', '.......oOo.', 'P.oOo......', '.....E.....'], paint: '#d8b48c', band: '#5a3a2a', wear: 0.15, floor: ['#a87850', '#9a6b46', 16], wallArt: [[9.1, '#2b2420', 'CHAI 20  COFFEE 60', 'wide'], [4.5, '#2f6b4f', 'WiFi']] },
  109: { name: 'Bhojanalaya', rows: ['kkkk.CC.S.V', '...........', 'nnn.nnn.nnn', 'DDD.DDD.DDD', 'nnn.nnn.nnn', '...........', '.P........P', '.....E.....'], paint: '#ffe2a8', band: '#c4483a', wear: 0.65, floor: ['#c98f6a', '#bd8460', 16], wallArt: [[5.9, '#c4383a', 'THALI ₹80', 'wide'], [7.5, '#f0c04a', 'शुद्ध']] },
  110: { name: 'Post office', rows: ['SS.F.F.FF.S', '...........', 'CCCCCCCCC..', '...........', '.q..q..q...', 'DD.......NN', 'uu........P', '.....E.....'], paint: '#f6e3cf', band: '#b5302a', wear: 0.6, floor: ['#c9b79a', '#bca98b', 16], wallArt: [[3, '#c4302a', 'POST', 'wide'], [6.6, '#fbf8ec', 'STAMPS']] },
  111: { name: 'Jewellery shop', rows: ['GGG.ll.GGG', '..........', 'GGGG..GGGG', '.j.j...j.j', '..........', 'P..LLL...P', '..........', '.....E....'], paint: '#fbeed0', band: '#7a1f38', wear: 0, floor: ['#e4d2b2', '#d9c4a0', 32], wallArt: [[1.7, '#7a1f38', '22K', 'wide'], [8, '#7a1f38', 'JEWELS', 'wide']] },
  112: { name: 'Coaching class', rows: ['..D.....S.P', '...........', 'NNNN..NNNN.', '...........', 'NNNN..NNNN.', '...........', 'NNNN..NNNN.', '.....E.....'], paint: '#f2f0dc', band: '#d9752a', wear: 0.3, floor: ['#cdbfa4', '#c1b294', 16], wallArt: [[5, '#24483c', 'KEEP TRYING', 'board'], [8.6, '#d7263d', 'RANK 1']] },
  113: { name: 'Shared PG room', rows: ['BB.S.S.BB', 'BB.....BB', '.........', 'BB.DD..wT', 'BB..h....', '......u..', '....E....'], paint: '#bfe0c8', band: '#4d8b6a', wear: 0.55, floor: ['#bfae94', '#b0a084', 16], wallArt: [[2.5, '#d9695a', 'RULES'], [6.5, '#e8b23a', 'photo', 'photo']] },
  114: { name: 'Metro coach', view: 'city', tall: 2.3, rows: ['mmm..mmm..mmm.', '.p...p....p...', '..............', 'mmm..E.mmm....'], paint: '#eef2f6', band: '#c4386a', wear: 0, floor: ['#b7bdc8', '#abb1bd', 16], wallArt: [] },
  115: { name: 'Call centre', rows: ['cccc.cccc.w', 'jjjj.jjjj..', '...........', 'cccc.cccc.P', 'jjjj.jjjj..', '...........', '..........V', '.....E.....'], paint: '#dfe6f0', band: '#6a4fa8', wear: 0.2, floor: ['#8f98ac', '#858ea2', 16], wallArt: [[2.2, '#22304a', 'CALLS 214', 'wide'], [6.8, '#d7263d', 'SMILE']] },
  116: { name: 'Supermarket', rows: ['VVVV.AAA.VVVV', '.............', '.AAAA..AAAA..', '.............', '.AAAA..AAAA..', '.............', '.C..C..C...i.', '......E......'], paint: '#f4f8ee', band: '#3f9c4a', wear: 0, floor: ['#e9ebe4', '#dfe2d9', 32], wallArt: [[6.5, '#d7263d', 'BUY 1 GET 1', 'wide']] },
  117: { name: 'Wedding hall', rows: ['ff.fMMMMf.ff', 'f..........f', '............', 'hhh.h..h.hhh', '............', 'hhh......hhh', 'f..........f', '......E.....'], paint: '#fbe0c8', band: '#c4386a', wear: 0, tall: 3, floor: ['#c4485a', '#b83f50', 32], wallArt: [[6, '#fbf0dc', 'शुभ विवाह', 'high']] },
  118: { name: 'City flat', rows: ['BB.K......LLP', 'BB...........', '...........t.', '.............', '.............', '............f', 'P...........S', '.....E.......'], paint: '#dfe9e4', band: '#7f9c94', wear: 0, floor: ['#c4a27c', '#b8956e', 16], wallArt: [[6, '#e8b23a', 'photo', 'photo'], [9.4, '#4d8fa8', 'SEA']] },

  119: { name: 'The top floor', tall: 3, rows: ['BB.K......LLLPSS', 'BB..............', '...........t....', '................', '..........oOo...', '................', 'P..........f...P', '.....E..........'], paint: '#efe4f2', band: '#7a4f9c', wear: 0, floor: ['#d9c4a8', '#cdb596', 32], wallArt: [[7, '#e8b23a', 'photo', 'photo'], [9.4, '#4d8fa8', 'SEA'], [14, '#7a4f9c', 'DO CUP', 'wide']] },

  /* ---------- on the way ---------- */
  153: { name: 'Highway dhaba, inside', rows: ['kkkkk.CC..V', '...........', 'nn.....nnnn', 'DD.....DDDD', 'nn.....nnnn', '...........', 'BB.......BB', 'BB...E...BB'], paint: '#f8c98a', band: '#c4383a', wear: 0.6, floor: ['#b98a64', '#ad7f5a', 16], wallArt: [[6.9, '#c4383a', 'DAL 90 · ROTI 10', 'wide'], [8.8, '#f0c04a', 'चाय']] },
  201: { name: 'Sleeper coach', view: 'fields', tall: 2.6, rows: ['b..bb..bb..bb..b', 'b.ub....b..b...b', '................', 'g.g..g.g..E..g.g'], paint: '#8fb4c8', band: '#3f6f94', wear: 0.35, floor: ['#7d8c94', '#74828a', 16], wallArt: [] },
  202: { name: 'Bus, inside', view: 'fields', tall: 2.1, rows: ['ssssssss..', '..........', '..u......d', 'sssss.E...'], paint: '#f3d9a0', band: '#c4485a', wear: 0.5, floor: ['#8d8478', '#857c70', 16], wallArt: [] },
  203: { name: 'HR cabin', rows: ['S.P..FFP', '....j...', '...DDX..', '...h.h..', '........', 'LL....P.', '....E...'], paint: '#e4e8ee', band: '#5b7eb0', wear: 0, floor: ['#a9805c', '#9d7551', 16], wallArt: [[2.6, '#fbf8ec', 'VALUES'], [4.2, '#22304a', 'HR', 'wide']] },
  204: { name: 'Station waiting room', rows: ['NNN.w.NNN.V', '...........', '.NNNN.NNNN.', '.....u.....', '.NNNN.NNNN.', '.u.........', 'P.........P', '.....E.....'], paint: '#e8d8b0', band: '#7a3f2c', wear: 0.55, floor: ['#b9ab92', '#ab9d84', 16], wallArt: [[5.4, '#1f3a6e', 'WAITING ROOM', 'wide'], [2.5, '#fbf8ec', 'TIME']] },
};
/** The town's rooms all share one door. */
export const EXIT: Pt = [5, 7];
export const exitOf = (id: number): Pt => { const rows = ROOMS[id]?.rows; if (!rows) return EXIT; const y = rows.findIndex((v) => v.includes('E')); return [rows[y].indexOf('E'), y]; };
export const sizeOf = (id: number): Pt => [ROOMS[id].rows[0].length, ROOMS[id].rows.length];
export const roomFree = (id: number, x: number, y: number) => '.E'.includes(ROOMS[id].rows[y]?.[x] ?? '#');
const PLATES = new Set([109, 153]);
export const roomTile = (id: number, x: number, y: number) => ROOMS[id].rows[y]?.[x] ?? '#';

export function buildRoom(id: number) {
  const r = ROOMS[id], g = new THREE.Group(), k = new Kit(), T = r.tall ?? 2.5, [RW, RH] = sizeOf(id);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH).rotateX(-Math.PI / 2), pbr(bake(RW * PX, RH * PX, floorTiles(r.floor[0], r.floor[1], r.floor[2], id), { bump: 1.2 })));
  floor.position.set(RW / 2, 0, RH / 2); floor.receiveShadow = true; g.add(floor);
  const wallOf = (len: number, seed: number) => { const w = len * PX, h = Math.round(T * PX); return pbr(bake(w, h, wall(w, h, { paint: r.paint, band: r.band, wear: r.wear, seed, dado: 28 }), { bump: 1.6 })); };
  const add = (len: number, x: number, z: number, ry: number, seed: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, T), wallOf(len, seed)); m.position.set(x, T / 2, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); };
  add(RW, RW / 2, 0, 0, id * 13); add(RH, 0, RH / 2, Math.PI / 2, id * 13 + 1); add(RH, RW, RH / 2, -Math.PI / 2, id * 13 + 2);
  k.box('plain', '#3a2f38', RW + 0.4, 0.12, 0.2, RW / 2, T, -0.1); for (const x of [-0.1, RW + 0.1]) k.box('plain', '#3a2f38', 0.2, 0.12, RH + 0.2, x, T, RH / 2);
  k.box('plain', '#3a2f38', RW + 0.4, 0.3, 0.12, RW / 2, -0.3, RH + 0.06);
  for (const [x, z] of [[RW / 2, 0.05]]) k.box('wood', '#6d4127', RW, 0.1, 0.05, x, 0, z);

  for (const [x, color, text, kind] of r.wallArt) {
    const w = kind === 'board' ? 4 : kind === 'screen' ? 7 : kind === 'wide' || kind === 'high' || kind === 'board2' ? 1.9 : 0.8, h = kind === 'board' ? 1.1 : kind === 'screen' ? 2.5 : kind === 'board2' ? 0.8 : kind === 'wide' || kind === 'high' ? 0.42 : 0.72;
    const t = canvasTexture(w * 48, h * 48, (c, cw, ch) => {
      c.fillStyle = color; c.fillRect(0, 0, cw, ch); c.strokeStyle = kind === 'board' ? '#8f5d38' : '#fff4dc'; c.lineWidth = 3; c.strokeRect(1, 1, cw - 2, ch - 2);
      const light = parseInt(color.slice(1, 3), 16) > 200; c.fillStyle = light ? '#7a1f2b' : '#fff4dc'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (kind === 'screen') { const v = c.createLinearGradient(0, 0, 0, ch); v.addColorStop(0, '#f3a860'); v.addColorStop(0.6, '#c4586a'); v.addColorStop(1, '#3b2a4a'); c.fillStyle = v; c.fillRect(0, 0, cw, ch); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(cw * 0.7, ch * 0.45, 15, 0, 7); c.fill(); c.fillStyle = '#241828'; for (let i = 0; i < cw; i += 3) c.fillRect(i, ch * 0.8 - Math.abs(Math.sin(i / 17)) * 12, 3, ch); c.fillRect(cw * 0.3, ch * 0.42, 8, 24); c.fillRect(cw * 0.3 + 1, ch * 0.33, 6, 7); return; }
      if (kind === 'photo') { for (const [i, s] of ['#b57b4f', '#a86f45', '#c08a5c', '#b57b4f'].entries()) { c.fillStyle = s; c.beginPath(); c.arc(9 + i * 7, 15 + (i > 1 ? 5 : 0), 3.4, 0, 7); c.fill(); c.fillStyle = ['#a3262a', '#2f5a9c', '#e8a317', '#2f6b4f'][i]; c.fillRect(6 + i * 7, 19 + (i > 1 ? 5 : 0), 7, 11); } return; }
      let s = 18; do c.font = `700 ${s--}px "Mukta", sans-serif`; while (c.measureText(text).width > cw - 8 && s > 7); c.fillText(text, cw / 2, ch / 2);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), kind === 'screen' ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.position.set(x, kind === 'screen' ? 1.9 : kind === 'high' ? 2.7 : 1.62, 0.03); m.receiveShadow = true; g.add(m);
  }

  const pc = (x: number, z: number) => { k.box('plain', '#2b2d38', 0.5, 0.36, 0.07, x, 0.86, z - 0.12); k.box('plain', '#7fd0e0', 0.44, 0.29, 0.02, x, 0.895, z - 0.08); k.box('plain', '#2b2d38', 0.1, 0.1, 0.1, x, 0.76, z - 0.12); k.box('plain', '#d7d9de', 0.42, 0.03, 0.15, x, 0.76, z + 0.17); };
  const desk = (x: number, z: number) => { k.box('wood', '#a8713f', 1, 0.07, 0.7, x, 0.69, z); for (const s of [-0.43, 0.43]) k.box('wood', '#82532f', 0.07, 0.69, 0.6, x + s, 0, z); };
  r.rows.forEach((row, j) => [...row].forEach((c, i) => {
    const x = i + 0.5, z = j + 0.5, first = r.rows[j - 1]?.[i] !== c && row[i - 1] !== c;
    if (c === 'C') { k.box('wood', '#9a6338', 1.0, 0.92, 0.56, x, 0, z); k.box('wood', '#c58d55', 1.04, 0.07, 0.72, x, 0.92, z); k.box('plain', r.band, 0.86, 0.5, 0.03, x, 0.2, z + 0.29); if (i % 3 === 1) k.box('plain', '#fbf8ec', 0.3, 0.04, 0.22, x, 0.99, z, 0.2); }
    if (c === 'X') { desk(x, z); pc(x, z); }
    if (c === 'D') { desk(x, z); if (!PLATES.has(id)) k.box('plain', ['#a3262a', '#2f5a9c', '#2f6b4f'][i % 3], 0.3, 0.08, 0.22, x - 0.15, 0.76, z, 0.3); if (PLATES.has(id)) { k.cyl('metal', '#c9ccd2', 0.23, 0.2, 0.03, x, 0.76, z, 14); k.cyl('plain', '#e8c98a', 0.09, 0.09, 0.03, x - 0.06, 0.78, z, 9); k.ball('plain', '#d9752a', 0.05, x + 0.1, 0.79, z - 0.05); k.ball('plain', '#5f9a3a', 0.05, x + 0.07, 0.79, z + 0.09); } else k.box('plain', '#fbf8ec', 0.24, 0.02, 0.3, x + 0.25, 0.76, z + 0.05, -0.2); }
    if (c === 'B' && first) { const cl = ['#c4485a', '#3f7fa6', '#6a9a5a'][(i + j) % 3]; k.box('wood', '#7d5030', 1.7, 0.36, 1.9, x + 0.5, 0, z + 0.5); k.box('plain', '#f2ead8', 1.6, 0.16, 1.84, x + 0.5, 0.36, z + 0.5); k.box('plain', cl, 1.64, 0.08, 1.2, x + 0.5, 0.48, z + 0.84); k.box('plain', '#ffffff', 0.9, 0.14, 0.4, x + 0.5, 0.5, z - 0.12); k.box('wood', '#6a4226', 1.74, 0.8, 0.08, x + 0.5, 0, z - 0.44); }
    if (c === 'H' && r.rows[j - 1]?.[i] !== 'H') { k.box('metal', '#c3ccd2', 0.86, 0.08, 1.9, x, 0.42, z + 0.5); k.box('plain', '#f6faf8', 0.8, 0.14, 1.84, x, 0.5, z + 0.5); k.box('plain', '#7fbfb0', 0.84, 0.05, 1.1, x, 0.62, z + 0.86); k.box('plain', '#ffffff', 0.6, 0.12, 0.34, x, 0.62, z - 0.14); for (const a of [-0.4, 0.4]) for (const b of [-0.42, 1.4]) k.cyl('metal', '#9aa5ac', 0.03, 0.03, 0.5, x + a, 0, z + b, 6); k.box('metal', '#c3ccd2', 0.86, 0.5, 0.05, x, 0.42, z - 0.44); k.cyl('metal', '#c3ccd2', 0.02, 0.02, 1.6, x + 0.46, 0, z - 0.3, 5); k.box('plain', '#dff2ee', 0.14, 0.24, 0.05, x + 0.46, 1.35, z - 0.3); }
    if (c === 'S') { k.box('wood', '#8a5a36', 0.94, 1.75, 0.44, x, 0, z - 0.2); for (let s = 0; s < 4; s++) for (let b = 0; b < 6; b++) k.box('plain', ['#c4383a', '#e8a317', '#2f6b4f', '#2f5a9c', '#f4e9cf', '#8d4478'][Math.floor(hash(b + i, s + j, id) * 6)], 0.1, 0.2 + hash(b, s, i) * 0.12, 0.06, x - 0.36 + b * 0.14, 0.12 + s * 0.42, z + 0.04); }
    if (c === 'F') { k.box('metal', '#7f8a94', 0.9, 1.3, 0.5, x, 0, z - 0.18); for (let s = 0; s < 3; s++) { k.box('metal', '#9aa5ae', 0.8, 0.36, 0.03, x, 0.08 + s * 0.42, z + 0.08); k.box('metal', '#d9dde2', 0.2, 0.04, 0.04, x, 0.24 + s * 0.42, z + 0.1); } k.box('plain', '#d9c08a', 0.6, 0.2, 0.36, x, 1.3, z - 0.18); }
    if (c === 'h') { k.box('wood', '#b5743f', 0.46, 0.06, 0.44, x, 0.42, z); for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) k.box('wood', '#8a5a34', 0.05, 0.42, 0.05, x + a, 0, z + b); if (j > 4 || id === 12 || id > 100) k.box('wood', '#b5743f', 0.46, 0.46, 0.05, x, 0.46, z - 0.2); }
    if (c === 'N') { k.box('wood', '#a8713f', 0.98, 0.06, 0.4, x, 0.66, z - 0.15); k.box('wood', '#8a5a34', 0.98, 0.05, 0.28, x, 0.38, z + 0.28); k.box('wood', '#6f4527', 0.06, 0.66, 0.5, x + (row[i - 1] === 'N' ? 0.4 : -0.4), 0, z); }
    if (c === 'M' && id !== 117) { desk(x, z); k.box('metal', '#2a2a33', 0.5, 0.08, 0.2, x, 0.76, z); k.box('metal', '#2a2a33', 0.1, 0.3, 0.14, x + 0.2, 0.82, z); k.box('metal', '#2a2a33', 0.44, 0.1, 0.13, x, 1.06, z); k.ring('metal', '#d3a64a', 0.11, 0.02, x + 0.3, 1.0, z, Math.PI / 2); k.box('plain', '#d9485f', 0.5, 0.02, 0.5, x - 0.2, 0.77, z + 0.12, 0.3); }
    if (c === 'Y') { k.cycle(x + 0.1, z, '#2f6b9c', 0.5); }
    if (c === 'K') { k.box('plain', '#b9ae9c', 0.96, 0.7, 0.6, x, 0, z - 0.12); k.box('metal', '#565d66', 0.6, 0.08, 0.36, x, 0.7, z - 0.12); k.cyl('metal', '#c9ccd2', 0.17, 0.19, 0.24, x - 0.05, 0.78, z - 0.12, 12); }
    if (c === 'P') { k.cyl('plain', '#b5583a', 0.17, 0.23, 0.34, x, 0, z, 10); for (let l = 0; l < 12; l++) { const a = l * 2.4; k.bar('plain', l % 2 ? '#3f8a4a' : '#62ab55', [x, 0.32, z], [x + Math.cos(a) * 0.32, 0.62 + (l % 4) * 0.12, z + Math.sin(a) * 0.32], 0.075); } }
    if (c === 'q') { k.cyl('metal', '#e8c25a', 0.05, 0.04, 0.86, x, 0, z, 8); k.cyl('metal', '#c49a35', 0.17, 0.15, 0.06, x, 0, z, 12); k.ball('metal', '#e8c25a', 0.075, x, 0.9, z); const n = row.indexOf('q', i + 1); if (n > 0) for (let s = 0; s < 6; s++) { const y = (u: number) => 0.78 - Math.sin(u * Math.PI) * 0.24; k.bar('plain', '#a3262a', [x + ((n - i) * s) / 6, y(s / 6), z], [x + ((n - i) * (s + 1)) / 6, y((s + 1) / 6), z], 0.05); } }
    if (c === 'T') { k.box('metal', '#3f6f8f', 0.8, 0.42, 0.52, x, 0, z); k.box('metal', '#5b8fb0', 0.84, 0.08, 0.56, x, 0.42, z); k.box('metal', '#e8c25a', 0.1, 0.12, 0.03, x, 0.34, z + 0.28); }
    if (c === 'R') { k.box('plain', '#cdd1d8', 0.7, 0.8, 0.56, x, 0, z - 0.1); k.box('plain', '#5b6470', 0.72, 0.12, 0.58, x, 0.8, z - 0.1); k.box('plain', '#ffffff', 0.34, 0.02, 0.3, x, 0.7, z + 0.26); }
    fixture(k, c, x, z, { row, i, j, first, id, band: r.band, rows: r.rows });
    if (c === 'E') { k.box('plain', '#a3262a', 0.94, 0.02, 0.7, x, 0.005, z); k.box('plain', '#e8a317', 0.8, 0.02, 0.56, x, 0.01, z); k.box('plain', '#a3262a', 0.66, 0.02, 0.42, x, 0.015, z); }
  }));
  if (r.view) scenery(g, k, r.view, RW, T);
  k.flush(g);
  g.position.copy(ORIGIN);
  return g;
}
