import * as THREE from 'three';
import { canvasTexture } from '../gfx/bake';
import { STAGES } from '../game/rules';
import { Kit } from './kit';

/** Your own place beside the tapri: a shop, then a café with two floors, then a glass office. It stands on these squares. */
export const PLOT: [number, number][] = [14, 15, 16].flatMap((x): [number, number][] => [[x, 16], [x, 17]]);
const X = 15.5, W = 2.75, BACK = 16.15, FRONT = 17.4;

function board(text: string, w: number, h: number, y: number, z = FRONT + 0.1) {
  const t = canvasTexture(512, Math.round((512 * h) / w), (c, a, b) => { c.fillStyle = '#a3262a'; c.fillRect(0, 0, a, b); c.strokeStyle = '#ffe3a3'; c.lineWidth = 8; c.strokeRect(9, 9, a - 18, b - 18); c.fillStyle = '#ffe3a3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(b * 0.56)}px "Mukta", sans-serif`; c.fillText(text, a / 2, b / 2 + b * 0.05, a - 50); });
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); m.position.set(X, y, z); m.castShadow = true; return m;
}
export function place(stage: number) {
  const g = new THREE.Group(), k = new Kit(), d = FRONT - BACK, z = (FRONT + BACK) / 2, name = STAGES[stage].sign, flat = (c: string, w: number, h: number, y: number, more = 0) => k.box('plain', c, w, h, d + more, X, y, z);
  const pots = (y = 0) => { for (const x of [X - W / 2 + 0.2, X + W / 2 - 0.2]) { k.cyl('plain', '#b5583a', 0.11, 0.15, 0.24, x, y, FRONT + 0.28, 9); for (let i = 0; i < 5; i++) k.ball('plain', i % 2 ? '#4f9a4a' : '#6cb85a', 0.12, x + Math.cos(i * 1.3) * 0.08, y + 0.36 + (i % 3) * 0.07, FRONT + 0.28 + Math.sin(i * 1.3) * 0.07); } };
  const awning = (y: number, a: string, b: string) => { for (let i = 0; i < 9; i++) k.box('plain', i % 2 ? b : a, W / 9 + 0.02, 0.05, 0.62, X - W / 2 + (i + 0.5) * (W / 9), y, FRONT + 0.28, 0, 0.36); };
  const window = (x: number, y: number, w: number, h: number) => { k.box('wood', '#6d4326', w + 0.12, h + 0.12, 0.05, x, y - 0.06, FRONT + 0.02); k.box('glow', '#ffd890', w, h, 0.04, x, y, FRONT + 0.05); k.box('wood', '#6d4326', 0.04, h, 0.03, x, y, FRONT + 0.08); };
  const door = (c: string) => { k.box('wood', c, 0.56, 1.18, 0.07, X + 0.78, 0.06, FRONT + 0.02); k.ball('metal', '#f2c84a', 0.035, X + 0.6, 0.62, FRONT + 0.08); };
  flat('#a59d90', W + 0.16, 0.06, 0, 0.7);
  if (stage === 1) { flat('#f2c14e', W, 1.95, 0); k.box('plain', '#2f8f7a', W + 0.03, 0.62, d + 0.03, X, 0, z); flat('#c4583a', W + 0.2, 0.1, 1.95, 0.2); window(X - 0.5, 0.74, 1.1, 0.6); door('#8a4a2a'); awning(1.42, '#d8342c', '#fff2d8'); g.add(board(name, 2.2, 0.36, 1.78, FRONT + 0.06)); k.box('wood', '#9b683f', 0.9, 0.05, 0.24, X - 0.5, 0.36, FRONT + 0.34); for (const s of [-0.38, 0.38]) k.box('wood', '#7d522d', 0.05, 0.34, 0.2, X - 0.5 + s, 0.04, FRONT + 0.34); }
  if (stage === 2) {
    flat('#b8543a', W, 3.5, 0); flat('#fff2d8', W + 0.12, 0.09, 1.86, 0.12); flat('#7a2c2a', W + 0.24, 0.13, 3.5, 0.24); window(X - 0.5, 0.62, 1.15, 0.72); door('#2f5a4a'); awning(1.5, '#2f8f7a', '#fff2d8'); for (const x of [-0.92, 0, 0.92]) window(X + x, 2.5, 0.56, 0.68);
    for (let i = 0; i < 11; i++) k.box('metal', '#3a3340', 0.025, 0.32, 0.025, X - 1.25 + i * 0.25, 1.95, FRONT + 0.42); k.box('metal', '#3a3340', 2.55, 0.04, 0.04, X, 2.26, FRONT + 0.42); k.box('plain', '#fff2d8', 2.6, 0.07, 0.5, X, 1.9, FRONT + 0.22); g.add(board(name, 2.5, 0.42, 3.42, FRONT + 0.1)); pots();
    for (let i = 0; i < 12; i++) k.ball('glow', ['#ffd060', '#ff8a6a', '#8ae0c0'][i % 3], 0.045, X - 1.3 + i * 0.236, 1.82 - Math.sin((i / 11) * Math.PI) * 0.1, FRONT + 0.6);
  }
  if (stage === 3) {
    flat('#33505f', W, 6.4, 0); for (let f = 0; f < 6; f++) { k.box('glass', '#9fd8f0', W - 0.1, 0.78, 0.06, X, 0.36 + f * 1.02 + (f ? 0.1 : 0), FRONT + 0.02); for (const x of [-0.9, 0, 0.9]) { k.box('glow', (f * 3 + x * 10) % 4 < 1 ? '#ffe2a0' : '#7cc4e4', 0.66, 0.5, 0.03, X + x, 0.5 + f * 1.02 + (f ? 0.1 : 0), FRONT + 0.05); k.box('metal', '#e8edf0', 0.04, 0.8, 0.05, X + x + 0.45, 0.36 + f * 1.02 + (f ? 0.1 : 0), FRONT + 0.05); } flat('#e8edf0', W + 0.08, 0.08, 1.2 + f * 1.02, 0.08); }
    k.box('plain', '#e8edf0', 1.5, 0.09, 0.62, X, 1.3, FRONT + 0.3); k.box('glow', '#ffe9b8', 0.84, 1.06, 0.05, X, 0.06, FRONT + 0.09); k.box('metal', '#e8edf0', 0.04, 1.06, 0.05, X, 0.06, FRONT + 0.12); g.add(board(name, 2.6, 0.5, 1.72, FRONT + 0.16)); flat('#26343c', W + 0.2, 0.16, 6.4, 0.2); pots();
    k.cyl('plain', '#fff4dc', 0.34, 0.46, 0.6, X, 6.56, z, 18); k.ring('plain', '#fff4dc', 0.2, 0.05, X + 0.52, 6.88, z); k.cyl('plain', '#8a4a24', 0.42, 0.42, 0.03, X, 7.14, z, 18);
  }
  k.flush(g, true, true); return g;
}
/** Lanterns over the counter: a small change for each step, seen while you serve. */
export function lanterns(stage: number, top: number) {
  const g = new THREE.Group(), k = new Kit(), c = ['', '#ffb45a', '#8ae0c0', '#ffd860'][stage], n = stage > 1 ? [-1.18, -0.86, 0.98, 1.22] : [-1.08, 1.12];
  if (stage) for (const [i, x] of n.entries()) { const y = top + 0.52 + (i % 2) * 0.1; k.bar('plain', '#2a2530', [x, y + 0.14, -0.62], [x, y + 0.6, -0.62], 0.008); k.cyl('metal', '#b98a3a', 0.05, 0.03, 0.03, x, y + 0.12, -0.62, 10); k.cyl('glow', c, 0.035, 0.06, 0.12, x, y, -0.62, 10); k.cyl('metal', '#b98a3a', 0.04, 0.04, 0.02, x, y - 0.02, -0.62, 10); }
  k.flush(g, false, true); return g;
}
