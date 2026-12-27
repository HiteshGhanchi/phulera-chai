import * as THREE from 'three';
import { mix, mul, rgb, type RGB } from './bake';
import { Grid } from './grid';

/** Small things you can hold, show in a bag, or put in a message. 32 x 32 pixels each, drawn by code. */

type Pen = {
  g: Grid;
  /** A filled block, a round thing, a line, and a few letters. */
  b: (x: number, y: number, w: number, h: number, c: string, round?: number) => void;
  r: (x: number, y: number, w: number, h: number, c: string) => void;
  o: (x: number, y: number, rx: number, ry: number, c: string, flat?: boolean) => void;
  l: (x0: number, y0: number, x1: number, y1: number, c: string, t?: number) => void;
  t: (s: string, x: number, y: number, c: string) => void;
};
/** A 3 x 5 pixel alphabet, just the signs the items need. */
const TYPE: Record<string, string> = {
  '₹': '111 001 111 010 001', '0': '111 101 101 101 111', '1': '010 110 010 010 111', '2': '111 001 111 100 111', '4': '101 101 111 001 001', '5': '111 100 111 001 111',
  A: '010 101 111 101 101', B: '110 101 110 101 110', C: '111 100 100 100 111', D: '110 101 101 101 110', E: '111 100 110 100 111', G: '111 100 101 101 111', I: '111 010 010 010 111', L: '100 100 100 100 111', M: '101 111 111 101 101', N: '110 101 101 101 101', O: '111 101 101 101 111', P: '111 101 111 100 100', Q: '111 101 101 111 001', R: '110 101 110 101 101', S: '111 100 111 001 111', T: '111 010 010 010 010', U: '101 101 101 101 111', Y: '101 101 010 010 010', '%': '101 001 010 100 101', '!': '010 010 010 000 010', '+': '000 010 111 010 000', '?': '111 001 011 000 010',
};
function pen(g: Grid): Pen {
  return {
    g, b: (x, y, w, h, c, round = 0) => g.block(x, y, w, h, rgb(c), round), r: (x, y, w, h, c) => g.rect(x, y, w, h, rgb(c)), o: (x, y, rx, ry, c, flat) => g.oval(x, y, rx, ry, rgb(c), undefined, !flat),
    l: (x0, y0, x1, y1, c, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) g.rect(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t, t, rgb(c)); },
    t: (s, x, y, c) => { [...s].forEach((ch, i) => (TYPE[ch] ?? '').split(' ').forEach((row, j) => [...row].forEach((v, k) => { if (v === '1') g.dot(x + i * 4 + k, y + j, rgb(c)); }))); },
  };
}
const lines = (p: Pen, y: number, n: number, x = 10, w = 12) => { for (let i = 0; i < n; i++) p.r(x, y + i * 3, w - (i % 2) * 4, 1, '#9c917e'); };
const card = (p: Pen, c: string, c2: string) => { p.b(3, 8, 26, 17, c, 2); p.r(5, 9, 22, 1, c2); };

export interface Item { id: string; name: string; group: 'Money' | 'Papers' | 'Phone and tech' | 'Travel' | 'Home' | 'Food' | 'Work' | 'Festival' | 'Signs'; draw: (p: Pen) => void }
const I = (id: string, name: string, group: Item['group'], draw: (p: Pen) => void): Item => ({ id, name, group, draw });

export const ITEMS: Item[] = [
  /* money. The notes are invented: a plain colour and a number, so they can't be mistaken for real ones. */
  I('note', 'Note', 'Money', (p) => { p.b(2, 9, 28, 14, '#8fb98a', 1); p.r(4, 11, 24, 10, '#b4d3a4'); p.o(16, 16, 5, 4.4, '#7aa878'); p.t('₹', 14, 14, '#2f5a3c'); p.r(5, 12, 3, 1, '#5d8a5e'); p.r(24, 19, 3, 1, '#5d8a5e'); }),
  I('notes', 'Bundle of notes', 'Money', (p) => { for (let i = 0; i < 4; i++) p.b(3 + i, 17 - i * 3, 25, 11, ['#6f9c74', '#7fae80', '#8fbd8c', '#a7cf9d'][i], 1); p.r(14, 8, 6, 19, '#f4e9cf'); p.t('₹', 15, 11, '#a3262a'); }),
  I('coins', 'Coins', 'Money', (p) => { for (const [x, y] of [[11, 24], [21, 25], [11, 20], [21, 21], [16, 16]]) { p.o(x, y, 6, 4, '#c98f2a'); p.o(x, y - 1, 5.4, 3.2, '#f2c84a'); } p.t('₹', 15, 13, '#8a5a14'); }),
  I('wallet', 'Wallet', 'Money', (p) => { p.b(7, 5, 17, 10, '#9fca94'); p.b(4, 9, 24, 18, '#7a4a30', 2); p.r(5, 12, 22, 1, '#a5693f'); p.b(20, 15, 9, 7, '#8f5a3a', 1); p.o(23, 18.5, 1.6, 1.6, '#f2c84a', true); }),
  I('gullak', 'Clay money pot', 'Money', (p) => { p.o(16, 19, 11, 10, '#c4683f'); p.b(12, 5, 8, 6, '#b35a34', 2); p.r(13, 9, 7, 2, '#3b2018'); p.r(6, 18, 21, 1, '#f4e9cf'); for (let i = 0; i < 6; i++) p.r(8 + i * 3, 21 + (i % 2), 1, 1, '#f4e9cf'); }),
  I('gold', 'Gold bangles', 'Money', (p) => { for (const [x, y] of [[13, 13], [19, 19]]) { p.o(x, y, 9, 9, '#e0a526'); p.g.oval(x, y, 6, 6, [255, 236, 170], undefined, false); for (let a = 0; a < 8; a++) p.r(x + Math.cos(a * 0.785) * 7.4, y + Math.sin(a * 0.785) * 7.4, 1, 1, '#fff2b8'); } p.g.oval(13, 13, 5, 5, [122, 30, 48], undefined, false); p.g.oval(19, 19, 5, 5, [122, 30, 48], undefined, false); }),
  I('card', 'Debit card', 'Money', (p) => { card(p, '#2f5a9c', '#6f9ad0'); p.b(6, 13, 6, 5, '#e8c25a', 1); for (let i = 0; i < 4; i++) p.r(6 + i * 5, 20, 4, 1, '#d9e6f6'); p.o(24, 21, 2.4, 2.4, '#e8a317', true); }),
  I('bill', 'Shop bill', 'Money', (p) => { p.b(9, 2, 14, 27, '#fdfbf4'); for (let i = 0; i < 7; i++) p.r(9 + i * 2, 28 + (i % 2), 2, 1, '#fdfbf4'); lines(p, 6, 5, 11, 9); p.r(11, 21, 10, 1, '#3b2a1a'); p.t('₹20', 11, 23, '#a3262a'); }),
  /* papers */
  I('idcard', 'Identity card', 'Papers', (p) => { p.b(2, 7, 28, 18, '#fbf5e4', 2); p.r(3, 8, 26, 3, '#e08a3a'); p.r(3, 21, 26, 3, '#4f8f5a'); p.b(5, 12, 7, 8, '#b9cfe0'); p.o(8.5, 15, 2, 2.2, '#a86f45', true); p.r(6, 18, 5, 2, '#a3262a'); for (let i = 0; i < 3; i++) p.r(14, 13 + i * 2, 12 - i * 3, 1, '#6b5236'); }),
  I('stamp', 'Rubber stamp', 'Papers', (p) => { p.o(16, 7, 5, 5, '#7d4e30'); p.b(14, 10, 5, 7, '#95603c'); p.b(8, 17, 17, 6, '#6a4226', 1); p.r(9, 23, 15, 2, '#a3262a'); p.r(5, 28, 23, 1, '#c4383a'); }),
  I('letter', 'Letter from home', 'Papers', (p) => { p.b(3, 8, 26, 18, '#a9cfe6', 1); p.l(3, 8, 16, 18, '#5f94b8'); p.l(28, 8, 16, 18, '#5f94b8'); for (let i = 0; i < 6; i++) p.r(4 + i * 4, 25, 2, 1, i % 2 ? '#c4383a' : '#1f3a6e'); p.b(23, 10, 4, 5, '#f2c84a'); }),
  I('newspaper', 'Newspaper', 'Papers', (p) => { p.b(3, 5, 26, 23, '#e8e2d2'); p.r(5, 7, 22, 3, '#3b3530'); p.b(5, 12, 10, 8, '#a8a092'); for (let i = 0; i < 5; i++) p.r(17, 12 + i * 2, 10, 1, '#8d8474'); for (let i = 0; i < 3; i++) p.r(5, 22 + i * 2, 22, 1, '#8d8474'); }),
  I('photo', 'Family photo', 'Papers', (p) => { p.b(4, 5, 24, 22, '#fffaf0'); p.b(6, 7, 20, 14, '#a9c9d6'); [['#b57b4f', '#a3262a', 10, 13], ['#a86f45', '#8d4478', 16, 12], ['#a86f45', '#2f5a9c', 21, 15]].forEach(([s, c, x, y]) => { p.o(x as number, y as number, 2.2, 2.4, s as string, true); p.r((x as number) - 2, (y as number) + 3, 5, 20 - (y as number) - 2, c as string); }); }),
  /* phone and tech */
  I('phone', 'Phone', 'Phone and tech', (p) => { p.b(9, 2, 15, 28, '#26283a', 2); p.r(11, 5, 11, 21, '#7fd0e0'); p.r(11, 5, 11, 3, '#4d9fb8'); for (let i = 0; i < 6; i++) p.r(12 + (i % 3) * 3, 11 + Math.floor(i / 3) * 5, 2, 3, ['#e8a317', '#a3262a', '#2f6b4f', '#8d4478', '#ffffff', '#2f5a9c'][i]); }),
  I('oldphone', 'Cracked phone', 'Phone and tech', (p) => { p.b(9, 2, 15, 28, '#3a3a40', 2); p.r(11, 5, 11, 21, '#5c7480'); p.l(12, 6, 17, 13, '#dfe8ec'); p.l(17, 13, 14, 20, '#dfe8ec'); p.l(17, 13, 21, 17, '#dfe8ec'); }),
  I('sim', 'SIM card', 'Phone and tech', (p) => { p.b(8, 4, 17, 25, '#e2521a', 2); p.r(8, 4, 4, 4, '#000000'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.g.px[((4 + i) * 32 + 8 + j) * 4 + 3] = i + j < 4 ? 0 : 255; p.g.rect(8, 7, 1, 1, rgb('#e2521a')); p.b(12, 14, 10, 11, '#e8c25a', 1); p.r(16, 14, 1, 11, '#a5802a'); p.r(12, 19, 10, 1, '#a5802a'); }),
  I('laptop', 'Laptop', 'Phone and tech', (p) => { p.b(5, 5, 22, 16, '#3a3f4e', 1); p.r(7, 7, 18, 12, '#8fd4e4'); p.r(9, 9, 10, 1, '#2f5a9c'); p.r(9, 12, 13, 1, '#ffffff'); p.r(9, 15, 7, 1, '#ffffff'); p.b(2, 21, 28, 5, '#b9bec9', 1); p.r(12, 23, 8, 1, '#8a90a0'); }),
  I('headphones', 'Headset', 'Phone and tech', (p) => { p.o(16, 15, 12, 12, '#33364a'); p.g.px.fill(0, 0, 0); for (let y = 4; y < 32; y++) for (let x = 0; x < 32; x++) { const u = (x - 15.5) / 9, v = (y - 15.5) / 9; if (u * u + v * v < 1 || y > 17) p.g.px[(y * 32 + x) * 4 + 3] = 0; } p.b(3, 14, 7, 11, '#c4383a', 2); p.b(22, 14, 7, 11, '#c4383a', 2); p.l(7, 25, 14, 28, '#33364a'); p.b(13, 26, 5, 3, '#33364a', 1); }),
  I('charger', 'Charger', 'Phone and tech', (p) => { p.b(5, 6, 11, 11, '#f4f4f0', 1); p.r(8, 2, 1, 4, '#b9bec9'); p.r(12, 2, 1, 4, '#b9bec9'); p.l(10, 17, 10, 24, '#e2e2dc'); p.l(10, 24, 22, 27, '#e2e2dc'); p.l(22, 27, 25, 18, '#e2e2dc'); p.b(23, 12, 5, 7, '#d5d8dd', 1); }),
  /* travel */
  I('trainticket', 'Train ticket', 'Travel', (p) => { p.b(2, 8, 28, 17, '#f6d9a8'); p.r(2, 8, 28, 4, '#a3262a'); p.b(5, 14, 12, 6, '#7a94a8', 1); p.r(6, 15, 3, 2, '#e8f4fa'); p.r(11, 15, 3, 2, '#e8f4fa'); p.r(4, 21, 14, 1, '#3b2a1a'); p.t('S4', 21, 15, '#a3262a'); }),
  I('busticket', 'Bus ticket', 'Travel', (p) => { p.b(8, 3, 16, 26, '#f7c9d2'); for (let i = 0; i < 8; i++) p.r(8 + i * 2, 3, 1, 1, '#d98a9c'); p.t('BUS', 10, 7, '#7a2f4a'); lines(p, 15, 3, 10, 10); p.t('₹15', 10, 23, '#7a2f4a'); }),
  I('metrocard', 'Metro card', 'Travel', (p) => { card(p, '#c4386a', '#f08ab0'); p.b(6, 12, 13, 8, '#ffffff', 2); p.r(8, 14, 3, 3, '#4d9fb8'); p.r(12, 14, 3, 3, '#4d9fb8'); p.r(6, 21, 20, 1, '#f3c23c'); }),
  I('backpack', 'Backpack', 'Travel', (p) => { p.b(12, 2, 8, 4, '#24407a', 1); p.b(6, 5, 20, 24, '#2f5a9c', 4); p.b(9, 16, 14, 10, '#3f72bc', 2); p.r(9, 19, 14, 1, '#1f3a6e'); p.r(15, 19, 2, 3, '#e8c25a'); p.r(8, 10, 16, 1, '#1f3a6e'); }),
  I('suitcase', 'Suitcase', 'Travel', (p) => { p.b(12, 3, 8, 6, '#5a3a24', 1); p.r(14, 5, 4, 3, '#c98a4b'); p.b(3, 8, 26, 19, '#a8623c', 2); p.r(8, 8, 2, 19, '#6f3f24'); p.r(22, 8, 2, 19, '#6f3f24'); p.b(14, 14, 5, 4, '#e8c25a', 1); }),
  I('trunk', 'Tin trunk', 'Travel', (p) => { p.b(2, 9, 28, 18, '#3f7fa6', 1); p.r(2, 14, 28, 1, '#28587a'); p.o(9, 21, 3, 3, '#f08a2c', true); p.o(23, 21, 3, 3, '#f08a2c', true); p.b(14, 12, 4, 6, '#d9c08a'); p.r(15, 15, 2, 1, '#3b2a1a'); }),
  I('umbrella', 'Umbrella', 'Travel', (p) => { p.g.oval(16, 15, 14, 12, rgb('#33364a'), (_, y) => y < 15); for (const x of [6, 13, 20, 27]) p.r(x, 14, 1, 2, '#1c1e2c'); p.r(16, 13, 1, 14, '#8a5a34'); p.r(13, 27, 4, 1, '#8a5a34'); p.r(13, 25, 1, 2, '#8a5a34'); p.r(16, 1, 1, 3, '#8a5a34'); }),
  I('helmet', 'Helmet', 'Travel', (p) => { p.o(15, 16, 12, 12, '#c4383a'); p.b(14, 14, 15, 7, '#26283a', 2); p.r(16, 15, 9, 1, '#8fb4d0'); p.r(7, 6, 14, 2, '#f4e9cf'); }),
  I('keys', 'Room keys', 'Travel', (p) => { p.o(11, 10, 7, 7, '#e8c25a'); p.g.oval(11, 10, 3.6, 3.6, INK, undefined, false); p.l(15, 14, 25, 25, '#e8c25a', 3); p.r(24, 21, 4, 2, '#c49a35'); p.r(20, 24, 2, 4, '#c49a35'); p.b(2, 17, 8, 9, '#a3262a', 1); p.t('4', 5, 19, '#fff4dc'); }),
  I('map', 'Folded map', 'Travel', (p) => { for (let i = 0; i < 4; i++) p.b(3 + i * 6.5, 6 + (i % 2) * 2, 7, 20, i % 2 ? '#d9e4b8' : '#c4d8a0'); p.l(4, 20, 13, 12, '#5fa8c8', 2); p.l(13, 12, 28, 16, '#5fa8c8', 2); p.l(8, 25, 24, 9, '#d98a4a'); p.o(22, 12, 2.4, 2.4, '#c4383a', true); }),
  /* home */
  I('gas', 'Gas cylinder', 'Home', (p) => { p.b(12, 2, 8, 5, '#a82a2e', 1); p.r(14, 4, 4, 2, '#3b1a1c'); p.b(6, 7, 20, 22, '#d9413f', 4); p.r(8, 15, 16, 5, '#f4e9cf'); p.r(10, 17, 12, 1, '#a3262a'); }),
  I('sewing', 'Sewing machine', 'Home', (p) => { p.b(3, 22, 26, 5, '#8a5a34', 1); p.b(8, 9, 18, 5, '#26222e', 2); p.b(21, 9, 5, 13, '#26222e', 1); p.b(8, 13, 4, 6, '#26222e'); p.r(10, 19, 1, 3, '#d5d8dd'); p.o(27, 12, 3, 3, '#d3a64a'); p.r(13, 10, 7, 1, '#e8c25a'); p.b(4, 19, 9, 3, '#d9485f'); }),
  I('radio', 'Old radio', 'Home', (p) => { p.l(22, 2, 26, 9, '#b9bec9'); p.b(3, 9, 26, 18, '#8f5a3a', 2); p.o(11, 18, 6, 6, '#d9c49a'); for (let i = 0; i < 4; i++) p.r(7, 14 + i * 2.4, 9, 1, '#6a4226'); p.r(19, 12, 8, 4, '#f7e6a0'); p.o(21, 22, 2, 2, '#e8c25a'); p.o(26, 22, 2, 2, '#e8c25a'); }),
  I('fan', 'Table fan', 'Home', (p) => { p.o(16, 12, 11, 11, '#8fb4c4'); p.g.oval(16, 12, 9.4, 9.4, [214, 232, 238], undefined, false); for (let a = 0; a < 3; a++) p.g.oval(16 + Math.cos(a * 2.09) * 4.6, 12 + Math.sin(a * 2.09) * 4.6, 4, 3.2, rgb('#4d8fa8')); p.o(16, 12, 2, 2, '#33364a', true); p.r(15, 22, 3, 5, '#5b6470'); p.b(9, 26, 15, 3, '#5b6470', 1); }),
  I('medicine', 'Medicine', 'Home', (p) => { p.b(4, 6, 11, 22, '#b5683a', 2); p.b(5, 3, 9, 4, '#f4f4f0', 1); p.r(4, 13, 11, 8, '#fbf8ec'); p.t('+', 8, 14, '#2f9e62'); p.b(17, 14, 13, 14, '#c9d2da', 1); for (let i = 0; i < 6; i++) p.o(20.5 + (i % 2) * 6, 17 + Math.floor(i / 2) * 4.2, 1.8, 1.5, '#e86a7a', true); }),
  I('book', 'School books', 'Home', (p) => { p.b(4, 21, 23, 6, '#2f6b4f', 1); p.b(6, 15, 22, 6, '#c4383a', 1); p.b(3, 9, 22, 6, '#2f5a9c', 1); for (const y of [23, 17, 11]) p.r(8, y, 15, 1, '#f4e9cf'); }),
  I('blouse', 'Blouse to stitch', 'Home', (p) => { p.b(9, 8, 15, 17, '#c4386a', 1); p.l(9, 9, 3, 16, '#c4386a', 5); p.l(21, 9, 26, 16, '#a82a58', 5); p.g.oval(16.5, 8, 4, 4, [250, 220, 190], undefined, false); p.r(9, 23, 15, 2, '#f2c84a'); p.l(6, 27, 26, 29, '#f4efe2'); }),
  I('tools', 'Cycle tools', 'Home', (p) => { p.l(5, 26, 21, 9, '#b9bec9', 4); p.o(23, 8, 5, 5, '#b9bec9'); p.g.rect(23, 3, 4, 6, INK); p.l(9, 5, 26, 24, '#8d5a34', 3); p.b(4, 2, 8, 6, '#5b6470', 1); }),
  /* food */
  I('chai', 'Cutting chai', 'Food', (p) => { for (let y = 0; y < 17; y++) p.g.block(9 + y * 0.18, 11 + y, 14 - y * 0.36, 1, y < 3 ? [230, 238, 240] : mix(rgb('#c98a4b'), rgb('#a5642f'), y / 17)); p.r(10, 13, 12, 1, '#e8c090'); p.l(12, 3, 13, 8, '#dfe4e6'); p.l(18, 2, 17, 8, '#dfe4e6'); }),
  I('samosa', 'Samosa', 'Food', (p) => { p.o(16, 26, 14, 4, '#e8e2d2'); for (const [ox, k] of [[7, 1], [16, 0.86]] as const) for (let y = 0; y < 15; y++) p.g.block(ox + 5 - y * 0.42, 10 + y, 2 + y * 0.86, 1, mul(rgb('#d9983f'), k - (y % 5 === 0 ? 0.12 : 0))); p.o(26, 23, 3.4, 2.4, '#4f8f3c'); }),
  I('thali', 'Thali', 'Food', (p) => { p.o(16, 17, 14, 12, '#b9bec9'); p.g.oval(16, 17, 12, 10, rgb('#dfe3e8'), undefined, false); p.o(10, 12, 3.6, 3, '#e8a317'); p.o(17, 10, 3.6, 3, '#4f8f3c'); p.o(23, 14, 3.4, 3, '#a8432a'); p.o(13, 21, 6, 4, '#fbf6e8'); p.o(22, 22, 4.4, 3.4, '#d9a566'); }),
  I('tiffin', 'Tiffin', 'Food', (p) => { p.b(11, 1, 10, 4, '#8f959e', 1); for (let i = 0; i < 3; i++) { p.b(6, 6 + i * 7, 20, 7, '#c9ced6', 1); p.r(6, 12 + i * 7, 20, 1, '#7d848e'); } p.r(5, 4, 2, 23, '#8f959e'); p.r(25, 4, 2, 23, '#8f959e'); }),
  I('sweets', 'Box of sweets', 'Food', (p) => { p.b(3, 14, 26, 14, '#c4383a', 1); p.r(3, 18, 26, 2, '#e8c25a'); for (let i = 0; i < 6; i++) p.o(7 + i * 3.7, 13 - (i % 2), 3, 3, ['#f2a33c', '#f7e6c0', '#e8b84a'][i % 3]); }),
  I('mango', 'Mango', 'Food', (p) => { p.o(16, 18, 10, 11, '#f0a52a'); p.o(12, 14, 4, 5, '#f7cf5c', true); p.o(21, 22, 4, 5, '#e2703a', true); p.r(16, 5, 1, 4, '#6a4226'); p.o(21, 6, 5, 2, '#4f8f3c'); }),
  I('coconut', 'Green coconut', 'Food', (p) => { p.o(16, 19, 11, 11, '#6aa84f'); p.o(16, 10, 5, 2.4, '#f4f0dc'); p.l(18, 10, 23, 1, '#e23b6e', 1); p.r(8, 20, 2, 5, '#4f8a3a'); }),
  /* work */
  I('hardhat', 'Safety helmet', 'Work', (p) => { p.g.oval(16, 19, 12, 13, rgb('#f2c230'), (_, y) => y < 20); p.b(2, 19, 28, 4, '#d9a520', 1); p.r(15, 6, 3, 13, '#fbe38a'); }),
  I('badge', 'Office badge', 'Work', (p) => { p.l(10, 1, 15, 10, '#2f5a9c', 2); p.l(22, 1, 16, 10, '#2f5a9c', 2); p.b(7, 10, 18, 19, '#fbfaf4', 1); p.r(7, 10, 18, 4, '#2f5a9c'); p.b(12, 16, 8, 7, '#b9cfe0'); p.o(16, 19, 2, 2.4, '#a86f45', true); p.r(10, 25, 12, 1, '#6b5236'); }),
  I('mop', 'Bucket and mop', 'Work', (p) => { p.l(24, 1, 17, 18, '#b07a48', 2); p.b(5, 16, 17, 13, '#3f8fb8', 2); p.r(5, 16, 17, 2, '#7cc0dc'); for (let i = 0; i < 6; i++) p.l(15 + i, 14, 13 + i * 1.4, 20, '#f4efe2'); }),
  I('parcel', 'Parcel', 'Work', (p) => { p.b(3, 8, 26, 20, '#c98f5a', 1); p.r(14, 8, 4, 20, '#e8c99a'); p.r(3, 8, 26, 2, '#e0ad78'); p.b(19, 18, 8, 7, '#fbf8ec'); p.r(20, 20, 6, 1, '#3b2a1a'); p.r(20, 22, 4, 1, '#3b2a1a'); }),
  I('clock', 'Clock', 'Work', (p) => { p.o(16, 16, 13, 13, '#a3262a'); p.g.oval(16, 16, 10.4, 10.4, [251, 248, 236], undefined, false); p.l(16, 16, 16, 8, '#26222e', 2); p.l(16, 16, 21, 19, '#26222e', 1); for (let a = 0; a < 12; a++) p.r(16 + Math.cos(a * 0.5236) * 9, 16 + Math.sin(a * 0.5236) * 9, 1, 1, '#6b5236'); }),
  /* festival */
  I('diya', 'Diya', 'Festival', (p) => { p.o(16, 8, 7, 7, '#ffe9a0', true); p.o(16, 10, 3, 6, '#f7a32a', true); p.o(16, 12, 1.6, 3, '#fff6cf', true); p.g.oval(16, 19, 12, 9, rgb('#b5532f'), (_, y) => y > 18); p.r(5, 18, 23, 2, '#d97a4a'); for (let i = 0; i < 5; i++) p.r(8 + i * 4, 23, 2, 1, '#f4e9cf'); }),
  I('gift', 'Gift', 'Festival', (p) => { p.b(4, 13, 24, 16, '#8d4478', 1); p.b(3, 10, 26, 5, '#a85a90', 1); p.r(14, 10, 4, 19, '#f2c84a'); p.o(11, 7, 4, 3, '#f2c84a'); p.o(21, 7, 4, 3, '#f2c84a'); }),
  I('garland', 'Garland', 'Festival', (p) => { for (let i = 0; i < 22; i++) { const a = Math.PI * (i / 21), x = 16 - Math.cos(a) * 12, y = 5 + Math.sin(a) * 19; p.o(x, y, 2.6, 2.6, i % 3 ? '#f08a2c' : '#f3c02f'); } p.o(16, 27, 3, 3, '#d7263d'); }),
  I('kite', 'Kite', 'Festival', (p) => { for (let y = 0; y < 20; y++) { const w = y < 10 ? y : 19 - y; p.g.rect(16 - w, 2 + y, w * 2 + 1, 1, y < 10 ? rgb('#d9485f') : rgb('#f2c230')); } p.r(16, 2, 1, 20, '#5a3a24'); p.r(7, 11, 19, 1, '#5a3a24'); p.l(16, 22, 20, 30, '#f4efe2'); p.r(17, 25, 4, 2, '#2f9e8f'); }),
  I('cracker', 'Sparkler', 'Festival', (p) => { p.l(6, 29, 18, 13, '#8f959e'); for (let a = 0; a < 14; a++) { const r = 5 + (a % 3) * 3; p.l(19, 11, 19 + Math.cos(a * 0.45) * r, 11 + Math.sin(a * 0.45) * r, a % 2 ? '#ffe28a' : '#f7a32a'); } p.o(19, 11, 2.4, 2.4, '#fffbe0', true); }),
  /* signs that float over a head or sit in a menu */
  I('heart', 'Heart', 'Signs', (p) => { p.o(11, 12, 6.5, 6.5, '#d7263d'); p.o(21, 12, 6.5, 6.5, '#d7263d'); for (let y = 0; y < 14; y++) p.g.rect(5 + y * 0.82, 14 + y, 22 - y * 1.64, 1, rgb('#d7263d')); p.r(8, 9, 3, 3, '#f58a9a'); }),
  I('lock', 'Safe', 'Signs', (p) => { p.o(16, 11, 8, 9, '#b9bec9'); p.g.oval(16, 12, 5, 6, INK, undefined, false); p.b(5, 14, 22, 15, '#2f6b4f', 2); p.o(16, 20, 2.4, 2.4, '#e8c25a', true); p.r(15, 21, 2, 5, '#e8c25a'); }),
  I('idea', 'Idea', 'Signs', (p) => { p.o(16, 13, 9, 10, '#ffe28a'); p.b(12, 21, 9, 6, '#8f959e', 1); p.r(12, 23, 9, 1, '#5b6470'); p.l(13, 12, 16, 17, '#e08a1f'); p.l(20, 12, 17, 17, '#e08a1f'); }),
];
const INK: RGB = [44, 27, 36];

const made = new Map<string, HTMLCanvasElement>();
export function itemCanvas(id: string) {
  const ready = made.get(id); if (ready) return ready;
  const g = new Grid(32, 32), c = document.createElement('canvas'); c.width = c.height = 32;
  const it = ITEMS.find((i) => i.id === id); if (!it) throw new Error(`No item called ${id}`);
  it.draw(pen(g)); g.outline(INK);
  const x = c.getContext('2d')!, d = x.createImageData(32, 32); d.data.set(g.px); x.putImageData(d, 0, 0); made.set(id, c);
  return c;
}
export const itemUrl = (id: string) => itemCanvas(id).toDataURL();
/** For a thing that floats over somebody's head, or lies on the ground. */
export function itemTexture(id: string) { const t = new THREE.CanvasTexture(itemCanvas(id)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
