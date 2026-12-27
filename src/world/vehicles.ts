import * as THREE from 'three';
import { canvasTexture } from '../gfx/bake';
import { hash } from '../gfx/noise';
import { Kit } from './kit';

/** Everything with wheels, rails or a keel. All face right (+x), stand on y = 0, and share one toy-like scale. */
type P = [number, number];
const GLASS = '#33454f', TYRE = '#26242c', STEEL = '#c9ccd2', DARK = '#33363f', CREAM = '#fff1d0';

const wheel = (k: Kit, x: number, z: number, r: number, t = 0.13) => { k.cyl('plain', TYRE, r, r, t, x, r - t / 2, z, 14, Math.PI / 2); k.cyl('metal', STEEL, r * 0.52, r * 0.52, t + 0.03, x, r - t / 2 - 0.015, z, 10, Math.PI / 2); };
const wheels = (k: Kit, xs: number[], w: number, r: number, t?: number) => xs.forEach((x) => [-1, 1].forEach((s) => wheel(k, x, s * (w / 2 - 0.05), r, t)));
const lights = (k: Kit, front: number, back: number, w: number, y: number, big = 0.12) => [-1, 1].forEach((s) => { k.box('glow', '#fff4c8', 0.03, big, big * 1.4, front, y, s * (w / 2 - 0.17)); if (back > -5) k.box('glow', '#ff4a3a', 0.03, big, big * 1.2, back, y, s * (w / 2 - 0.15)); });
/** The windows on both sides, drawn as thin dark panes. */
const panes = (k: Kit, x0: number, n: number, step: number, w: number, y: number, pw: number, ph: number, c = GLASS) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { k.box('plain', c, pw, ph, 0.03, x0 + i * step, y, s * (w / 2 + 0.005)); k.box('plain', '#7fa3b4', pw * 0.3, ph * 0.86, 0.034, x0 + i * step - pw * 0.24, y + ph * 0.07, s * (w / 2 + 0.005)); } };

const car = (body: P[], cabin: P[], roof: [number, number, number], axles: number[], w = 1.02, r = 0.21) => (k: Kit, c: string) => {
  k.cut('plain', c, body, w, 0, 0, 0, 0, 0.05); k.cut('plain', GLASS, cabin, w - 0.12, 0, 0, 0, 0, 0.03);
  k.box('plain', c, roof[1] - roof[0], 0.07, w - 0.08, (roof[0] + roof[1]) / 2, roof[2], 0);
  for (const s of [-1, 1]) { k.box('plain', c, 0.07, roof[2] - 0.55, 0.05, (roof[0] + roof[1]) / 2, 0.56, s * (w / 2 - 0.05)); k.box('plain', c, 0.1, 0.09, 0.13, roof[1] + 0.16, 0.66, s * (w / 2 + 0.02)); }
  const f = Math.max(...body.map((p) => p[0])) + 0.05, b = Math.min(...body.map((p) => p[0])) - 0.05;
  wheels(k, axles, w, r); lights(k, f, b, w, 0.42); k.box('plain', '#fbf8ec', 0.02, 0.1, 0.34, f, 0.26, 0); k.box('plain', '#fbf8ec', 0.02, 0.1, 0.34, b, 0.3, 0); k.box('plain', DARK, 0.02, 0.1, 0.44, f - 0.005, 0.4, 0);
};
const SEDAN: [P[], P[], [number, number, number], number[]] = [[[-1.2, 0.2], [-1.24, 0.58], [-0.9, 0.64], [1.0, 0.6], [1.24, 0.5], [1.26, 0.2]], [[-0.86, 0.6], [-0.56, 0.96], [0.3, 0.96], [0.72, 0.6]], [-0.55, 0.28, 0.95], [-0.74, 0.76]];
const HATCH: typeof SEDAN = [[[-0.94, 0.2], [-0.98, 0.62], [0.62, 0.62], [0.96, 0.5], [0.98, 0.2]], [[-0.9, 0.6], [-0.78, 1.0], [0.16, 1.0], [0.56, 0.6]], [-0.8, 0.14, 0.99], [-0.6, 0.6]];
const SUV: typeof SEDAN = [[[-1.18, 0.26], [-1.2, 0.74], [0.6, 0.74], [1.1, 0.68], [1.14, 0.26]], [[-1.12, 0.72], [-1.06, 1.18], [0.24, 1.18], [0.6, 0.72]], [-1.08, 0.24, 1.17], [-0.72, 0.72]];

const twoWheeler = (scooter: boolean) => (k: Kit, c: string) => {
  for (const x of [-0.42, 0.44]) wheel(k, x, 0.045, scooter ? 0.17 : 0.23, 0.09);
  if (scooter) { k.cut('plain', c, [[-0.55, 0.26], [-0.5, 0.56], [-0.02, 0.56], [0.02, 0.24]], 0.26, 0, 0, 0, 0, 0.04); k.box('plain', c, 0.36, 0.06, 0.26, 0.14, 0.18, 0); k.box('plain', c, 0.06, 0.5, 0.28, 0.34, 0.2, 0, 0, 0, 0.18); k.box('plain', DARK, 0.5, 0.08, 0.22, -0.24, 0.58, 0); }
  else { k.box('plain', c, 0.36, 0.16, 0.2, 0.08, 0.5, 0); k.box('plain', DARK, 0.5, 0.08, 0.2, -0.3, 0.54, 0); k.box('metal', '#7d848e', 0.3, 0.24, 0.2, 0.02, 0.22, 0); k.bar('metal', STEEL, [-0.1, 0.2, 0.12], [-0.6, 0.24, 0.14], 0.06); k.bar('metal', DARK, [0.3, 0.62, 0], [0.44, 0.24, 0], 0.05); }
  k.bar('metal', DARK, [0.26, 0.82, -0.24], [0.26, 0.82, 0.24], 0.035); k.box('plain', c, 0.1, 0.14, 0.16, 0.33, 0.7, 0); k.box('glow', '#fff4c8', 0.03, 0.08, 0.1, 0.39, 0.72, 0); k.box('glow', '#ff4a3a', 0.03, 0.06, 0.1, -0.57, 0.46, 0);
};
/** Somebody riding. Boxes, but with a helmet, so they read as a person at once. */
const rider = (k: Kit, x: number, shirt: string, helmet: string, y = 0.6) => { k.box('plain', shirt, 0.24, 0.42, 0.32, x, y, 0, 0, 0, -0.12); k.ball('plain', helmet, 0.17, x + 0.05, y + 0.56, 0); k.box('plain', '#1c2130', 0.05, 0.1, 0.2, x + 0.19, y + 0.5, 0); for (const s of [-1, 1]) { k.bar('plain', shirt, [x, y + 0.34, s * 0.17], [x + 0.36, y + 0.22, s * 0.2], 0.08); k.bar('plain', '#3a4458', [x, y, s * 0.12], [x + 0.26, y - 0.06, s * 0.17], 0.12); k.bar('plain', '#3a4458', [x + 0.26, y - 0.06, s * 0.17], [x + 0.2, y - 0.38, s * 0.17], 0.09); } };

const auto = (k: Kit, c: string, electric = false) => {
  if (electric) { k.box('plain', c, 1.5, 0.3, 0.86, 0, 0.24, 0); k.box('plain', c, 0.08, 0.8, 0.8, 0.72, 0.3, 0); k.box('glass', '#bfe0ea', 0.04, 0.44, 0.7, 0.78, 0.72, 0); for (const x of [-0.66, 0.66]) for (const s of [-0.38, 0.38]) k.box('metal', STEEL, 0.04, 0.9, 0.04, x, 0.5, s); k.box('plain', '#f4efe2', 1.64, 0.08, 0.96, 0, 1.38, 0); k.box('plain', c, 1.66, 0.05, 0.98, 0, 1.34, 0); k.box('plain', '#7a2f3a', 0.3, 0.16, 0.76, 0.02, 0.54, 0); k.box('plain', '#7a2f3a', 0.3, 0.16, 0.76, -0.56, 0.54, 0); k.box('plain', '#7a2f3a', 0.06, 0.36, 0.76, -0.7, 0.66, 0); wheels(k, [-0.48], 0.94, 0.2, 0.09); wheel(k, 0.66, 0.045, 0.2, 0.09); }
  else {
    k.cut('plain', '#2c2c34', [[-0.72, 0.18], [-0.76, 0.62], [0.5, 0.62], [0.78, 0.4], [0.74, 0.18]], 0.92, 0, 0, 0, 0, 0.05); k.box('plain', c, 1.36, 0.1, 0.96, -0.06, 0.56, 0);
    k.cut('plain', c, [[-0.8, 0.92], [-0.74, 1.24], [-0.6, 1.36], [0.36, 1.36], [0.5, 1.26], [0.5, 1.2], [-0.62, 1.2], [-0.64, 0.92]], 0.96, 0, 0, 0, 0, 0.04); k.box('plain', c, 0.08, 0.5, 0.92, -0.72, 0.6, 0);
    k.box('glass', '#bfe0ea', 0.04, 0.56, 0.74, 0.56, 0.68, 0, 0, 0, 0.22); for (const s of [-0.44, 0.44]) { k.bar('plain', '#2c2c34', [0.62, 0.6, s], [0.44, 1.26, s], 0.05); k.box('plain', '#2c2c34', 0.05, 0.66, 0.05, -0.12, 0.6, s); }
    k.box('plain', '#8d2f3a', 0.3, 0.14, 0.76, -0.46, 0.64, 0); k.box('plain', '#8d2f3a', 0.08, 0.36, 0.76, -0.62, 0.7, 0); wheels(k, [-0.46], 0.94, 0.19, 0.1); wheel(k, 0.6, 0.05, 0.19, 0.1);
  }
  k.box('glow', '#fff4c8', 0.05, 0.12, 0.14, 0.8, 0.5, 0); for (const s of [-0.34, 0.34]) k.box('glow', '#ff4a3a', 0.03, 0.08, 0.1, -0.79, 0.4, s);
};

const bus = (len: number, w: number, stripe: string, low: boolean, luggage: boolean) => (k: Kit, c: string) => {
  const y = low ? 0.16 : 0.3, h = 1.36, f = len / 2;
  k.box('plain', c, len, 0.62, w, 0, y, 0); k.box('plain', stripe, len + 0.02, 0.14, w + 0.02, 0, y + 0.36, 0); k.box('plain', low ? c : CREAM, len - 0.04, 0.62, w - 0.04, 0, y + 0.62, 0); k.box('plain', c, len, 0.12, w, 0, y + h - 0.12, 0); k.box('plain', '#f4f1e6', len - 0.5, 0.06, w - 0.3, 0, y + h, 0);
  const n = Math.round((len - 0.9) / 0.5); panes(k, -f + 0.36, n, 0.5, w - 0.02, y + 0.72, 0.42, 0.42);
  k.box('plain', GLASS, 0.03, 0.56, w - 0.2, f + 0.005, y + 0.62, 0); k.box('plain', '#7fa3b4', 0.034, 0.4, w * 0.2, f + 0.008, y + 0.7, -w * 0.2); k.box('glow', low ? '#ffb545' : '#fbe9b0', 0.03, 0.13, w - 0.34, f + 0.01, y + 1.21, 0);
  k.box('plain', DARK, 0.34, 0.92, 0.03, f - 0.34, y + 0.12, w / 2 + 0.005); k.box('plain', '#7fa3b4', 0.13, 0.7, 0.034, f - 0.42, y + 0.24, w / 2 + 0.006);
  wheels(k, [-f + 0.62, f - 0.72], w, 0.25, 0.16); lights(k, f + 0.02, -f - 0.02, w, y + 0.16, 0.13); k.box('plain', DARK, 0.03, 0.12, w * 0.5, f + 0.01, y + 0.12, 0);
  if (luggage) { for (const s of [-0.4, 0.4]) k.bar('metal', STEEL, [-f + 0.3, y + h + 0.16, s], [f - 0.7, y + h + 0.16, s], 0.03); for (let i = 0; i < 4; i++) k.box(i % 2 ? 'wood' : 'plain', ['#8f5d38', '#3f7fa6', '#6aa86a', '#c98a4b'][i], 0.42, 0.24, 0.6, -f + 0.6 + i * 0.5, y + h + 0.05, 0); for (let i = 0; i < 3; i++) k.ring('plain', i % 2 ? '#f3b61f' : '#f08a2c', 0.1 + i * 0.05, 0.02, f + 0.03, y + 0.5, 0, Math.PI / 2); }
};

const cab = (k: Kit, c: string, x: number, w: number, trim: string) => {
  k.box('plain', c, 0.86, 1.1, w, x, 0.34, 0); k.box('plain', trim, 0.9, 0.12, w + 0.04, x, 0.72, 0); k.box('plain', GLASS, 0.03, 0.4, w - 0.16, x + 0.435, 0.92, 0); k.box('plain', '#7fa3b4', 0.034, 0.3, w * 0.24, x + 0.44, 0.97, -w * 0.18); for (const s of [-1, 1]) { k.box('plain', GLASS, 0.36, 0.34, 0.03, x + 0.12, 0.94, s * (w / 2 + 0.005)); k.box('plain', trim, 0.03, 0.2, 0.1, x + 0.5, 0.94, s * (w / 2 + 0.06)); }
  k.box('metal', STEEL, 0.05, 0.22, w * 0.6, x + 0.44, 0.44, 0); lights(k, x + 0.45, -9, w, 0.46, 0.14); k.box('plain', trim, 0.3, 0.24, w * 0.9, x + 0.2, 1.44, 0);
};
const tails = (k: Kit, x: number, w: number, y = 0.44) => [-1, 1].forEach((s) => k.box('glow', '#ff4a3a', 0.03, 0.1, 0.14, x, y, s * (w / 2 - 0.12)));
const truck = (k: Kit, c: string) => {
  const w = 1.18; cab(k, c, 1.3, w, '#f3c23c'); k.box('metal', DARK, 3.4, 0.14, 0.7, 0, 0.3, 0);
  k.box('wood', '#c98a4b', 2.5, 0.08, w, -0.5, 0.44, 0); for (const s of [-1, 1]) { k.box('plain', c, 2.5, 0.62, 0.06, -0.5, 0.5, s * w / 2); for (let i = 0; i < 5; i++) k.box('plain', ['#f3c23c', '#2f8f7a', '#e23b6e', '#3f7fb8', '#f3c23c'][i], 0.36, 0.4, 0.075, -1.5 + i * 0.5, 0.6, s * w / 2, 0, 0, i % 2 ? 0.785 : 0); }
  k.box('plain', c, 0.06, 0.62, w, -1.74, 0.5, 0); k.box('plain', '#f3c23c', 0.07, 0.24, w * 0.7, -1.75, 0.7, 0); for (let i = 0; i < 9; i++) k.box('plain', ['#d9c49a', '#cdb583', '#e2d2ac'][i % 3], 0.78, 0.26, 0.5, -1.3 + (i % 3) * 0.8, 1.02 + Math.floor(i / 6) * 0.25, (Math.floor(i / 3) % 2 ? 0.27 : -0.27), hash(i, 2) * 0.2);
  wheels(k, [1.24, -0.7, -1.25], w, 0.27, 0.2); tails(k, -1.78, w); for (const s of [-0.4, 0, 0.4]) k.box('plain', '#1c1c22', 0.02, 0.34, 0.07, 1.78, 0.02, s);
};
const pickup = (load: 'box' | 'veg' | 'tank' | 'trash') => (k: Kit, c: string) => {
  const w = 1.02; k.box('plain', c, 0.66, 0.86, w, 0.72, 0.24, 0); k.box('plain', GLASS, 0.03, 0.34, w - 0.14, 1.055, 0.68, 0); for (const s of [-1, 1]) k.box('plain', GLASS, 0.3, 0.3, 0.03, 0.78, 0.7, s * (w / 2 + 0.005)); k.box('metal', DARK, 2.1, 0.12, 0.6, 0, 0.24, 0); wheels(k, [0.66, -0.62], w, 0.2); lights(k, 1.07, -9, w, 0.38); tails(k, -1.08, w, 0.32);
  if (load === 'box') { k.box('plain', '#f7f4ea', 1.4, 0.98, w + 0.06, -0.34, 0.36, 0); for (const s of [-1, 1]) { k.box('plain', c, 1.4, 0.16, 0.02, -0.34, 0.5, s * (w / 2 + 0.035)); k.box('wood', '#c98f5a', 0.34, 0.3, 0.02, -0.34, 0.8, s * (w / 2 + 0.04)); } }
  if (load === 'veg') { k.box('plain', c, 1.4, 0.06, w, -0.34, 0.38, 0); for (const s of [-1, 1]) k.box('plain', c, 1.4, 0.3, 0.05, -0.34, 0.42, s * w / 2); k.box('plain', c, 0.05, 0.3, w, -1.03, 0.42, 0); for (let i = 0; i < 26; i++) k.ball('plain', ['#6aa84f', '#e2703a', '#d7263d', '#8d4a9c', '#f2c84a'][Math.floor(i / 5.4)], 0.13, -0.92 + (i % 9) * 0.145, 0.56 + (i % 2) * 0.08, -0.34 + Math.floor(i / 9) * 0.34); }
  if (load === 'tank') { k.cyl('plain', '#4fa3c8', 0.46, 0.46, 1.44, -0.34, 0.1, 0, 18, 0, Math.PI / 2); for (const x of [-0.9, -0.34, 0.2]) k.cyl('metal', STEEL, 0.475, 0.475, 0.05, x, 0.795, 0, 18, 0, Math.PI / 2); k.cyl('metal', '#59616e', 0.14, 0.14, 0.1, -0.34, 1.26, 0, 10); }
  if (load === 'trash') { k.box('plain', '#3f8f5a', 1.4, 0.7, w, -0.34, 0.36, 0); k.box('plain', '#2f6f46', 1.42, 0.08, w + 0.04, -0.34, 0.9, 0); for (let i = 0; i < 12; i++) k.ball('plain', ['#33363f', '#e8e2d2', '#5a4a3c', '#4d8fa8'][i % 4], 0.17, -0.9 + (i % 6) * 0.22, 1.05, -0.24 + Math.floor(i / 6) * 0.44); }
};
const tractor = (k: Kit, c: string) => {
  k.box('plain', c, 0.8, 0.36, 0.44, 1.5, 0.52, 0); k.box('plain', '#f4efe2', 0.82, 0.05, 0.46, 1.5, 0.86, 0); k.box('metal', DARK, 0.04, 0.3, 0.4, 1.92, 0.54, 0); k.cyl('metal', DARK, 0.035, 0.035, 0.5, 1.62, 0.9, 0.12, 7); k.box('plain', c, 0.5, 0.3, 0.8, 0.86, 0.6, 0); k.box('plain', DARK, 0.3, 0.12, 0.36, 0.86, 0.92, 0); k.box('plain', DARK, 0.06, 0.32, 0.36, 0.7, 0.98, 0); k.ring('plain', '#1c1e26', 0.15, 0.022, 1.16, 1.12, 0, Math.PI / 2, 0.5);
  wheels(k, [0.84], 1.12, 0.42, 0.2); wheels(k, [1.72], 0.86, 0.24, 0.13); lights(k, 1.95, -9, 0.66, 0.68, 0.1);
  k.box('metal', DARK, 0.7, 0.07, 0.1, 0.32, 0.38, 0); k.box('wood', '#a8623c', 1.8, 0.1, 1.1, -0.86, 0.42, 0); for (const s of [-1, 1]) k.box('wood', '#c4783f', 1.8, 0.32, 0.06, -0.86, 0.5, s * 0.55); k.box('wood', '#c4783f', 0.06, 0.32, 1.1, -1.74, 0.5, 0);
  for (let i = 0; i < 40; i++) k.bar('plain', ['#8fb04a', '#a9c45c', '#b59a52'][i % 3], [-1.7 + hash(i, 1) * 0.3, 0.68 + Math.floor(i / 10) * 0.13, -0.48 + (i % 10) * 0.106], [-0.1 + hash(i, 2) * 0.3, 0.72 + Math.floor(i / 10) * 0.13, -0.48 + (i % 10) * 0.106], 0.09); wheels(k, [-0.86], 1.24, 0.3, 0.14);
};
const beaconBar = (k: Kit, x: number, y: number) => { k.box('metal', DARK, 0.16, 0.05, 0.62, x, y, 0); k.box('glow', '#ff3a3a', 0.13, 0.1, 0.25, x, y + 0.05, -0.16); k.box('glow', '#4a8aff', 0.13, 0.1, 0.25, x, y + 0.05, 0.16); };
const van = (k: Kit, c: string) => { k.cut('plain', c, [[-1.2, 0.22], [-1.22, 1.3], [0.5, 1.3], [0.92, 0.74], [1.2, 0.62], [1.22, 0.22]], 1.06, 0, 0, 0, 0, 0.05); k.box('plain', GLASS, 0.04, 0.52, 0.86, 0.79, 0.74, 0, 0, 0, 0.63); for (const s of [-1, 1]) { k.box('plain', GLASS, 0.36, 0.34, 0.03, 0.3, 0.8, s * 0.535); k.box('plain', GLASS, 0.6, 0.3, 0.03, -0.66, 0.84, s * 0.535); } wheels(k, [-0.74, 0.78], 1.08, 0.22); lights(k, 1.27, -1.27, 1.04, 0.42); };

const coach = (k: Kit, c: string, band: string, len: number, metro: boolean) => {
  const w = 1.5, f = len / 2, y = 0.36;
  k.box(metro ? 'metal' : 'plain', c, len - 0.08, 1.36, w, 0, y, 0); k.box('plain', band, len - 0.06, metro ? 0.16 : 0.1, w + 0.02, 0, y + (metro ? 0.36 : 0.5), 0); if (!metro) k.box('plain', band, len - 0.06, 0.08, w + 0.02, 0, y + 1.2, 0);
  k.cut(metro ? 'metal' : 'plain', metro ? '#cfd6de' : '#9aa5ab', [[-0.74, 0], [-0.6, 0.18], [-0.3, 0.27], [0.3, 0.27], [0.6, 0.18], [0.74, 0]], len - 0.06, 0, y + 1.34, 0, Math.PI / 2, 0.01);
  const n = Math.round((len - 1.4) / 0.5); if (metro) { panes(k, -f + 0.52, Math.round((len - 0.6) / 0.62), 0.62, w, y + 0.66, 0.5, 0.42); for (let d = 0; d < 3; d++) for (const s of [-1, 1]) { k.box('metal', '#aab4bf', 0.56, 1.1, 0.03, -f + len * (0.2 + d * 0.3), y + 0.06, s * (w / 2 + 0.015)); k.box('plain', GLASS, 0.18, 0.5, 0.034, -f + len * (0.2 + d * 0.3) - 0.13, y + 0.56, s * (w / 2 + 0.017)); k.box('plain', GLASS, 0.18, 0.5, 0.034, -f + len * (0.2 + d * 0.3) + 0.13, y + 0.56, s * (w / 2 + 0.017)); } }
  else { panes(k, -f + 0.94, n, 0.5, w, y + 0.7, 0.36, 0.36); for (const x of [-f + 0.38, f - 0.38]) for (const s of [-1, 1]) { k.box('plain', DARK, 0.36, 1.02, 0.03, x, y + 0.1, s * (w / 2 + 0.005)); k.box('metal', STEEL, 0.44, 0.05, 0.2, x, y - 0.14, s * (w / 2 + 0.04)); } for (let i = 0; i < 4; i++) k.cyl('metal', '#7d868c', 0.12, 0.12, 0.08, -f + 1 + (i * (len - 2)) / 3, y + 1.6, 0, 9); }
  for (const x of [-f + 0.8, f - 0.8]) { k.box('metal', DARK, 1.0, 0.16, 1.1, x, 0.18, 0); for (const a of [-0.3, 0.3]) for (const s of [-1, 1]) k.cyl('metal', '#4a4d57', 0.18, 0.18, 0.08, x + a, 0.14, s * 0.52, 12, Math.PI / 2); }
  k.box('plain', '#26262e', 0.1, 1.1, 0.7, f, y + 0.1, 0);
};
const loco = (k: Kit, c: string) => {
  const w = 1.5; k.box('metal', DARK, 3.7, 0.16, w, 0, 0.3, 0); k.cut('plain', c, [[-1.8, 0.44], [-1.8, 1.72], [1.35, 1.72], [1.72, 1.36], [1.86, 0.9], [1.86, 0.44]], w, 0, 0, 0, 0, 0.06); k.box('plain', '#fff1d0', 3.5, 0.18, w + 0.02, -0.06, 0.86, 0); k.box('plain', '#fff1d0', 0.04, 0.18, w - 0.1, 1.92, 0.86, 0);
  k.box('plain', GLASS, 0.04, 0.42, w - 0.34, 1.62, 1.26, 0, 0, 0, 0.8); for (const s of [-1, 1]) { k.box('plain', GLASS, 0.32, 0.34, 0.03, 1.12, 1.24, s * (w / 2 + 0.005)); for (let i = 0; i < 5; i++) k.box('metal', '#6b7480', 0.34, 0.34, 0.03, -1.4 + i * 0.46, 1.2, s * (w / 2 + 0.005)); } lights(k, 1.93, -1.9, w, 0.6, 0.15); k.box('glow', '#fff4c8', 0.06, 0.14, 0.24, 1.62, 1.66, 0); k.box('metal', '#e8a317', 0.1, 0.26, w, 1.94, 0.2, 0);
  k.bar('metal', '#6b7480', [-0.8, 1.8, 0], [-0.2, 2.2, 0], 0.05); k.bar('metal', '#6b7480', [-0.2, 2.2, 0], [-0.7, 2.62, 0], 0.05); k.bar('metal', '#33363f', [-0.7, 2.62, -0.5], [-0.7, 2.62, 0.5], 0.05);
  for (const x of [-1.1, 1.1]) for (const a of [-0.42, 0, 0.42]) for (const s of [-1, 1]) k.cyl('metal', '#4a4d57', 0.2, 0.2, 0.08, x + a, 0.16, s * 0.54, 12, Math.PI / 2);
};
const boat = (k: Kit, c: string) => { k.cut('wood', c, [[-1.3, 0.42], [-1.0, 0.02], [0.8, 0.02], [1.5, 0.58], [1.42, 0.62], [0.75, 0.34], [-1.0, 0.34], [-1.28, 0.5]], 0.86, 0, 0, 0, 0, 0.05); k.box('wood', '#6a4226', 1.7, 0.05, 0.66, -0.12, 0.3, 0); k.box('plain', '#f3c23c', 1.9, 0.07, 0.9, -0.1, 0.24, 0); for (const x of [-0.7, 0.1]) k.box('wood', '#c98f5a', 0.18, 0.06, 0.8, x, 0.42, 0); k.cyl('wood', '#8a5a34', 0.03, 0.03, 1.6, 0.3, 0.3, 0, 6); k.add('plain', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0.27, 1.85, 0, 0.27, 0.62, 0, -0.75, 0.62, 0, 0.27, 1.85, 0.01, -0.75, 0.62, 0.01, 0.27, 0.62, 0.01], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0], 2)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8], 3)), '#f4e6c4'); };

export interface Vehicle { name: string; len: number; color: string; group: 'Two and three wheels' | 'Cars' | 'Buses and trucks' | 'Rail' | 'Work and water'; draw: (k: Kit, c: string) => void; label?: [string, number, number, number, number, string, string] }
/** label: words, x, y, width, height, board colour, letter colour. Painted on the south side. */
const V = (name: string, group: Vehicle['group'], len: number, color: string, draw: Vehicle['draw'], label?: Vehicle['label']): Vehicle => ({ name, group, len, color, draw, label });
export const VEHICLES = {
  auto: V('Auto rickshaw', 'Two and three wheels', 1.7, '#f2c230', (k, c) => auto(k, c)),
  autogreen: V('Green auto', 'Two and three wheels', 1.7, '#4f9c4a', (k, c) => auto(k, c)),
  erickshaw: V('E-rickshaw', 'Two and three wheels', 1.7, '#3f8fd0', (k, c) => auto(k, c, true)),
  scooter: V('Scooter', 'Two and three wheels', 1.2, '#c4485a', (k, c) => twoWheeler(true)(k, c)),
  cycle: V('Cycle', 'Two and three wheels', 1.2, '#c4383a', (k, c) => k.cycle(0, 0, c)),
  bike: V('Motorbike', 'Two and three wheels', 1.2, '#2f5a9c', (k, c) => twoWheeler(false)(k, c)),
  riderbike: V('Motorbike with rider', 'Two and three wheels', 1.2, '#b8343a', (k, c) => { twoWheeler(false)(k, c); rider(k, -0.12, '#4d7a8f', '#f2c230'); }),
  delivery: V('Delivery scooter', 'Two and three wheels', 1.3, '#f4efe2', (k, c) => { twoWheeler(true)(k, c); rider(k, -0.06, '#e2521a', '#26283a'); k.box('plain', '#e2521a', 0.42, 0.46, 0.46, -0.46, 0.66, 0); k.box('plain', '#fff4dc', 0.43, 0.12, 0.47, -0.46, 0.84, 0); }),
  cyclerickshaw: V('Cycle rickshaw', 'Two and three wheels', 1.9, '#c4386a', (k, c) => { k.at(0.5, 0, 0, 0, () => k.cycle(0, 0, '#2f6b9c')); for (const s of [-0.42, 0.42]) { k.ring('plain', TYRE, 0.32, 0.03, -0.52, 0.34, s); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; k.bar('metal', STEEL, [-0.52 + Math.cos(a) * 0.3, 0.34 + Math.sin(a) * 0.3, s], [-0.52 - Math.cos(a) * 0.3, 0.34 - Math.sin(a) * 0.3, s], 0.012); } } k.box('plain', c, 0.6, 0.12, 0.72, -0.44, 0.6, 0); k.box('plain', '#f2c84a', 0.1, 0.46, 0.72, -0.76, 0.66, 0); k.cut('plain', c, [[-0.95, 1.0], [-0.86, 1.36], [-0.5, 1.5], [0.02, 1.42], [0.02, 1.36], [-0.5, 1.42], [-0.8, 1.3], [-0.88, 1.0]], 0.8, 0, 0, 0, 0, 0.02); k.box('metal', DARK, 0.7, 0.05, 0.05, 0, 0.36, 0); }),
  handcart: V('Handcart', 'Two and three wheels', 1.9, '#4d8fa8', (k, c) => { k.box('wood', c, 1.5, 0.09, 0.8, 0, 0.56, 0); for (const x of [-0.5, 0.5]) for (const s of [-0.42, 0.42]) { k.ring('wood', '#4a3324', 0.26, 0.04, x, 0.3, s); k.bar('wood', '#6a4a30', [x - 0.24, 0.3, s], [x + 0.24, 0.3, s], 0.04); k.bar('wood', '#6a4a30', [x, 0.06, s], [x, 0.54, s], 0.04); } for (const s of [-0.3, 0.3]) k.bar('wood', '#8a5a34', [0.7, 0.58, s], [1.05, 0.72, s], 0.05); for (let i = 0; i < 24; i++) k.ball('plain', ['#f0a52a', '#6aa84f', '#d7263d'][Math.floor(i / 8)], 0.12, -0.62 + (i % 8) * 0.175, 0.74, -0.24 + Math.floor(i / 8) * 0.24); }),
  hatch: V('Small car', 'Cars', 2, '#d9485f', car(...HATCH)),
  sedan: V('Car', 'Cars', 2.6, '#e8ebee', car(...SEDAN)),
  taxi: V('City taxi', 'Cars', 2.6, '#26262e', (k, c) => { car(...SEDAN)(k, c); k.box('plain', '#f2c230', 0.95, 0.075, 0.96, -0.13, 0.965, 0); k.box('glow', '#ffd75a', 0.14, 0.12, 0.34, -0.1, 1.03, 0); }),
  suv: V('Big car', 'Cars', 2.4, '#4a5a70', car(...SUV, 1.1, 0.25)),
  wedding: V('Wedding car', 'Cars', 2.6, '#f7f3ea', (k, c) => { car(...SEDAN)(k, c); for (let i = 0; i < 34; i++) k.ball('plain', ['#d7263d', '#f08a2c', '#fff4ec'][i % 3], 0.07, i < 18 ? 0.8 + (i % 2) * 0.1 : -0.6 + (i - 18) * 0.055, i < 18 ? 0.66 : 1.03, i < 18 ? -0.42 + i * 0.05 : ((i % 2) - 0.5) * 0.7); }),
  police: V('Police jeep', 'Cars', 2.4, '#f4f4f0', (k, c) => { car(...SUV, 1.1, 0.25)(k, c); k.box('plain', '#1f3a6e', 2.36, 0.14, 1.12, -0.03, 0.4, 0); beaconBar(k, -0.4, 1.24); }, ['POLICE', -0.3, 0.58, 0.8, 0.17, '#f4f4f0', '#a3262a']),
  ambulance: V('Ambulance', 'Cars', 2.5, '#fbfaf4', (k, c) => { van(k, c); k.box('plain', '#d7263d', 2.4, 0.12, 1.08, 0, 0.48, 0); beaconBar(k, 0.2, 1.34); k.box('plain', '#d7263d', 0.26, 0.09, 0.025, -0.2, 0.96, 0.535); k.box('plain', '#d7263d', 0.09, 0.26, 0.025, -0.2, 0.875, 0.535); }),
  van: V('School van', 'Cars', 2.5, '#f2c230', (k, c) => { van(k, c); k.box('plain', '#26262e', 2.4, 0.06, 1.08, 0, 0.56, 0); for (let i = 0; i < 5; i++) k.box('plain', ['#c4383a', '#2f5a9c', '#2f6b4f', '#8d4478', '#e2521a'][i], 0.26, 0.26, 0.4, -0.94 + i * 0.32, 1.36, 0); }, ['SCHOOL VAN', -0.45, 0.6, 1.1, 0.16, '#f2c230', '#26262e']),
  citybus: V('City bus', 'Buses and trucks', 4.2, '#3f9c5a', (k, c) => bus(4.2, 1.2, '#f4f1e6', true, false)(k, c), ['कम धुआँ · CITY BUS', -0.3, 0.24, 2, 0.24, '#3f9c5a', '#fff4dc']),
  acbus: V('AC bus', 'Buses and trucks', 4.2, '#c4386a', (k, c) => bus(4.2, 1.2, '#fff1d0', true, false)(k, c)),
  statebus: V('Country bus', 'Buses and trucks', 3.8, '#d9485f', (k, c) => bus(3.8, 1.2, '#f3c23c', false, true)(k, c), ['फुलेरा · PHULERA', -0.3, 0.36, 2, 0.24, '#d9485f', '#fff4dc']),
  sleeperbus: V('Night bus', 'Buses and trucks', 4.4, '#3a3f78', (k, c) => { bus(4.4, 1.22, '#f3c23c', false, false)(k, c); k.box('plain', c, 4.3, 0.44, 1.2, 0, 1.68, 0); panes(k, -1.7, 7, 0.56, 1.2, 1.74, 0.46, 0.26, '#8a5a9c'); }),
  truck: V('Painted truck', 'Buses and trucks', 3.6, '#e2703a', truck),
  tempo: V('Delivery van', 'Buses and trucks', 2.2, '#2f8f9c', pickup('box')),
  vegtruck: V('Vegetable pickup', 'Buses and trucks', 2.2, '#4d8a4a', pickup('veg')),
  tanker: V('Water tanker', 'Buses and trucks', 2.2, '#d9a53a', pickup('tank')),
  trash: V('Garbage truck', 'Buses and trucks', 2.2, '#3f8f5a', pickup('trash')),
  loco: V('Railway engine', 'Rail', 3.8, '#b8343a', loco),
  coach: V('Sleeper coach', 'Rail', 5.4, '#3f6f9c', (k, c) => coach(k, c, '#e8dcb8', 5.4, false), ['SLEEPER', -0.6, 0.94, 1.1, 0.16, '#3f6f9c', '#fff4dc']),
  coachred: V('General coach', 'Rail', 5.4, '#a8453a', (k, c) => coach(k, c, '#e8dcb8', 5.4, false)),
  metro: V('Metro coach', 'Rail', 5, '#e2e7ec', (k, c) => coach(k, c, '#c4386a', 5, true)),
  metrohead: V('Metro front', 'Rail', 5, '#e2e7ec', (k, c) => { coach(k, c, '#c4386a', 5, true); k.cut('metal', c, [[2.4, 0.36], [2.4, 1.72], [2.62, 1.6], [2.86, 0.96], [2.86, 0.36]], 1.46, 0, 0, 0, 0, 0.05); k.box('plain', '#1c2130', 0.04, 0.66, 1.2, 2.84, 1.0, 0, 0, 0, 0.32); lights(k, 2.93, -9, 1.4, 0.56, 0.12); k.box('glow', '#ffb545', 0.04, 0.12, 0.7, 2.68, 1.62, 0); }),
  tractor: V('Tractor and trolley', 'Work and water', 3.7, '#c4383a', tractor),
  roller: V('Road roller', 'Work and water', 2.2, '#f2b230', (k, c) => { k.cyl('metal', '#7d848e', 0.42, 0.42, 1.0, 0.74, -0.08, 0, 18, Math.PI / 2); k.cyl('metal', '#7d848e', 0.42, 0.42, 1.0, -0.72, -0.08, 0, 18, Math.PI / 2); k.box('plain', c, 1.3, 0.44, 0.84, -0.1, 0.66, 0); for (const a of [-0.6, 0.2]) for (const s of [-0.36, 0.36]) k.box('metal', DARK, 0.05, 0.7, 0.05, a, 1.08, s); k.box('plain', c, 1.1, 0.07, 0.92, -0.2, 1.76, 0); }),
  digger: V('Digger', 'Work and water', 3, '#f2b230', (k, c) => { for (const s of [-0.4, 0.4]) { k.box('plain', '#33333b', 1.5, 0.36, 0.26, 0, 0.02, s); for (const x of [-0.7, 0.7]) k.cyl('metal', '#59616e', 0.18, 0.18, 0.28, x, 0.06, s, 12, Math.PI / 2); } k.box('plain', c, 1.1, 0.5, 0.84, -0.2, 0.44, 0); k.box('plain', GLASS, 0.5, 0.56, 0.46, 0.06, 0.9, -0.16); k.box('plain', c, 0.54, 0.06, 0.5, 0.06, 1.44, -0.16); k.bar('plain', c, [0.3, 0.8, 0.22], [1.2, 1.7, 0.22], 0.16); k.bar('plain', c, [1.2, 1.7, 0.22], [1.8, 0.8, 0.22], 0.13); k.cut('metal', '#7d848e', [[1.6, 0.4], [1.62, 0.8], [2.0, 0.76], [2.06, 0.42], [1.8, 0.3]], 0.46, 0, 0, 0.22, 0, 0.03); }),
  boat: V('Fishing boat', 'Work and water', 2.8, '#2f6f9c', boat),
  boatred: V('Red boat', 'Work and water', 2.8, '#b8443a', boat),
} satisfies Record<string, Vehicle>;
export type VehicleId = keyof typeof VEHICLES;

const made = new Map<string, THREE.Group>();
/** A ready vehicle. Copies share their shapes, so a full road is cheap. */
export function vehicle(id: VehicleId, color?: string) {
  const v = VEHICLES[id] as Vehicle, key = id + (color ?? '');
  if (!made.has(key)) {
    const g = new THREE.Group(), k = new Kit(); v.draw(k, color ?? v.color); k.flush(g, true, true);
    if (v.label && v.label[3] > 0.1) { const [text, x, y, w, h, bg, ink] = v.label, wide = id === 'police' ? 1.1 : id === 'van' ? 1.06 : id === 'coach' ? 1.5 : 1.2, t = canvasTexture(Math.round(w * 80), Math.round(h * 80), (c, cw, ch) => { c.fillStyle = color ?? bg; c.fillRect(0, 0, cw, ch); c.fillStyle = ink; let s = ch; do c.font = `700 ${s--}px "Mukta", sans-serif`; while (c.measureText(text).width > cw - 4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 1); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.set(x, y + h / 2, wide / 2 + 0.025); m.receiveShadow = true; g.add(m); }
    made.set(key, g);
  }
  return made.get(key)!.clone();
}
