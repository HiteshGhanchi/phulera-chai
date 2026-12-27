import * as THREE from 'three';
import { critter, star } from './critter';
import { BANGS, CURLS, dark, face, FRINGE, INK, lite } from './people';

/** People are drawn by code: one set of choices makes a walking sprite sheet here, and a large face in people.ts. */
export interface Look {
  skin: string; hair: string;
  hairStyle: 'spiky' | 'short' | 'side' | 'slick' | 'bun' | 'braid' | 'bald' | 'cap' | 'wavy' | 'long' | 'pony' | 'curly' | 'turban' | 'scarf' | 'helmet';
  top: string; bottom: string;
  outfit: 'shirt' | 'saree' | 'kurta' | 'suit' | 'dhoti' | 'coat' | 'uniform' | 'tee' | 'apron' | 'vest' | 'lab' | 'lungi';
  /** `box` is a delivery rider's square bag. */
  bag?: 'back' | 'sling' | 'box'; badge?: boolean; mask?: boolean; phones?: boolean;
  accent?: string; glasses?: boolean; moustache?: boolean; beard?: boolean; small?: boolean; bindi?: boolean;
  /** The cloth around the neck, in this colour. */ neck?: string; stubble?: boolean; /** Eye colour. */ iris?: string; /** Star glasses, in this colour. */ stars?: string;
  /** Not a person at all: see critter.ts. */ beast?: 'panda' | 'samosa';
}
export type Mood = 'calm' | 'push' | 'worry' | 'happy' | 'sad' | 'cry' | 'angry' | 'shock' | 'shy' | 'tired';
export const MOODS: Mood[] = ['calm', 'happy', 'push', 'worry', 'sad', 'cry', 'angry', 'shock', 'shy', 'tired'];

export const SPRITE_W = 128, SPRITE_H = 176;
type View = 'down' | 'up' | 'side';
type Pt = [number, number];
const SHOE = '#4a3030';

/** One figure in a space 200 wide and 275 high, feet at 266. Limbs are fat lines with an ink line around them. */
function person(c: CanvasRenderingContext2D, l: Look, view: View, frame: number) {
  const { skin, hair, top, bottom } = l, acc = l.accent ?? '#e8a317', shade = dark(skin, 0.24), front = view === 'down', side = view === 'side', step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const long = ['saree', 'dhoti', 'lungi'].includes(l.outfit), robe = ['kurta', 'suit', 'lab'].includes(l.outfit), lady = ['braid', 'bun', 'long', 'pony', 'scarf'].includes(l.hairStyle) && !l.beard, legs = l.outfit === 'dhoti' ? '#f4ecd8' : l.outfit === 'saree' ? top : bottom;
  const fill = (d: string, color: string, ink = 4.6) => { const q = new Path2D(d); c.fillStyle = color; c.fill(q); if (ink) { c.lineWidth = ink; c.strokeStyle = INK; c.stroke(q); } };
  const line = (d: string, w: number, color: string) => { c.lineWidth = w; c.strokeStyle = color; c.stroke(new Path2D(d)); };
  const limb = (pts: Pt[], w: number, color: string) => { const d = pts.length > 2 ? `M${pts[0]} Q${pts[1]} ${pts[2]}` : `M${pts[0]} L${pts[1]}`; line(d, w + 8, INK); line(d, w, color); };
  /** Fills a shape, puts the right side of it in shadow, and then draws its edge. */
  const solid = (d: string, color: string, from: number) => { const q = new Path2D(d); c.fillStyle = color; c.fill(q); c.save(); c.clip(q); c.fillStyle = 'rgba(58,16,48,.2)'; c.fillRect(from, 0, 200, 300); c.restore(); c.lineWidth = 4.6; c.strokeStyle = INK; c.stroke(q); };
  const dot = (x: number, y: number, r: number, color: string, ry = r) => { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fillStyle = color; c.fill(); };
  c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(100, 266); c.scale(l.small ? 0.76 : 0.94, l.small ? 0.76 : 0.94); c.translate(-100, -266);
  if (l.beast) { for (const [d, f, ink = 4.6] of critter(l, view, step)) { const q = new Path2D(d); if (f !== 'none') { c.fillStyle = f; c.fill(q); } if (ink) { c.lineWidth = ink; c.strokeStyle = INK; c.stroke(q); } } c.restore(); return; }
  const bob = step ? -3 : 0, wide = lady ? 24 : 29, waist = lady ? 18 : 24, Y = (y: number) => y + bob;

  /* legs and shoes */
  const foot = (x: number, y: number, far = false) => side ? fill(`M${x - 9},${y - 8} H${x + 6} Q${x + 19},${y - 5} ${x + 19},${y + 4} H${x - 9}Z`, far ? dark(SHOE) : SHOE) : fill(`M${x - 10},${y + 4} Q${x - 11},${y - 10} ${x},${y - 10} Q${x + 11},${y - 10} ${x + 10},${y + 4}Z`, SHOE);
  if (long) {
    for (const k of [-1, 1]) { const x = side ? 100 + k * step * 13 : 100 + k * 11, y = 262 - (step === k ? 5 : 0); fill(`M${x - 9},${y - 8} H${x + (side ? 14 : 9)} V${y + 3} H${x - 9}Z`, skin); }
    const w = side ? 24 + Math.abs(step) * 6 : 31, d = `M${100 - waist},${Y(166)} H${100 + waist} Q${100 + w + 2},214 ${100 + w},252 H${100 - w} Q${100 - w - 2},214 ${100 - waist},${Y(166)}Z`; solid(d, legs, 112);
    if (l.outfit !== 'lungi') line(`M${100 - w + 3},246 H${100 + w - 3}`, 6, l.outfit === 'dhoti' ? dark(legs, 0.3) : acc); else for (const y of [196, 214, 232]) line(`M${100 - w + 5},${y} H${100 + w - 5}`, 4, acc); line(`M${104 + step * 3},${Y(178)} Q${108 + step * 5},212 ${103 + step * 6},242`, 3, dark(legs, 0.45));
  } else if (side) {
    const leg = (k: number, far: boolean) => { const fx = 99 + k * 23, y = 262 - (k && far ? 7 : 0); limb([[100, Y(176)], [102 + k * 13, 216], [fx, y - 12]], 17, far ? dark(bottom, 0.32) : bottom); foot(fx, y, far); }; leg(-step, true); leg(step, false);
  } else for (const k of [-1, 1]) { const up = step === k ? 9 : 0; limb([[100 + k * 13, Y(176)], [100 + k * 14, 248 - up]], 18, k > 0 ? dark(bottom, 0.16) : bottom); foot(100 + k * 14, 262 - up); }

  /* arms: the far one first */
  const sleeve = l.outfit === 'saree' ? acc : l.outfit === 'lab' ? '#eef2f5' : l.outfit === 'vest' ? top : top, bare = ['shirt', 'tee', 'apron', 'lungi', 'vest'].includes(l.outfit) || l.outfit === 'saree';
  const arm = (k: number, far: boolean) => {
    const sx = side ? 100 : 100 + k * (wide + 1), sw = side ? (far ? -step : step) * -24 : 0, ex = side ? 100 + sw * 0.55 : sx + k * 7, ey = Y(142), hx = side ? 104 + sw : sx + k * 6, hy = Y(170) - (side ? Math.abs(step) * 5 : k * step * 5), tone = far && side ? 0.32 : k > 0 && !side ? 0.16 : 0;
    limb([[sx, Y(118)], [ex, ey], [hx, hy]], 11, dark(skin, tone)); const q = 0.5, mx = bare ? (sx + ex) / 2 : hx * 0.86 + ex * 0.14, my = bare ? Y(118) + (ey - Y(118)) * (0.6 + q * 0.3) : hy - 6; limb(bare ? [[sx, Y(118)], [mx, my]] : [[sx, Y(118)], [ex, ey], [mx, my]], 14, dark(sleeve, tone)); if (l.neck && bare) line(`M${mx - 7},${my + 4} H${mx + 7}`, 5, lite(sleeve, 0.4));
  };
  if (side) arm(1, true); else { arm(-1, false); arm(1, false); }
  if (l.bag && view === 'side') solid(l.bag === 'box' ? `M34,${Y(94)} H84 V${Y(162)} H34Z` : `M56,${Y(112)} Q48,${Y(150)} 60,${Y(166)} H86 V${Y(112)}Z`, dark(acc, 0.1), 70);

  /* body */
  const hem = robe ? 212 : l.outfit === 'coat' ? 190 : 182, w0 = side ? 19 : wide, w1 = side ? 17 : waist + (robe ? 7 : 2), body = `M${100 - w0},${Y(114)} Q100,${Y(103)} ${100 + w0},${Y(114)} L${100 + (side ? 19 : waist + 1)},${Y(158)} L${100 + w1},${Y(hem)} Q100,${Y(hem + 6)} ${100 - w1},${Y(hem)} L${100 - (side ? 19 : waist + 1)},${Y(158)}Z`;
  const cloth = l.outfit === 'lab' ? '#f4f7f8' : l.outfit === 'vest' ? '#f07a24' : top; solid(body, cloth, side ? 108 : 113); c.save(); c.clip(new Path2D(body));
  const bar = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x, Y(y), w, h); };
  if (l.outfit === 'saree') { line(front ? `M74,${Y(106)} L132,${Y(180)}` : `M126,${Y(106)} L68,${Y(180)}`, 22, dark(top, 0.16)); line(front ? `M84,${Y(100)} L142,${Y(174)}` : `M116,${Y(100)} L58,${Y(174)}`, 5, acc); }
  if (l.outfit === 'suit') { if (side) bar(92, 104, 15, 90, acc); else { bar(72, 104, 13, 92, acc); bar(115, 104, 13, 92, dark(acc, 0.12)); } bar(60, 206, 80, 6, acc); }
  if (l.outfit === 'kurta') { bar(60, 206, 80, 6, acc); if (front) { bar(96, 104, 8, 48, acc); } }
  if (l.outfit === 'tee') bar(60, 134, 80, 17, acc);
  if (l.outfit === 'vest') { bar(60, 150, 80, 9, '#eaf07a'); if (!side) { bar(78, 104, 9, 90, '#eaf07a'); bar(113, 104, 9, 90, '#eaf07a'); } }
  if (l.outfit === 'coat' && front) { fill(`M86,${Y(104)} L100,${Y(150)} L114,${Y(104)}Z`, '#f7f1e6', 3); fill(`M97,${Y(110)} H103 L106,${Y(138)} L100,${Y(147)} L94,${Y(138)}Z`, acc, 2.4); line(`M100,${Y(150)} V${Y(192)}`, 3, dark(top, 0.5)); }
  if (l.outfit === 'lab' && front) { fill(`M88,${Y(104)} L100,${Y(144)} L112,${Y(104)}Z`, top, 3); line(`M100,${Y(144)} V${Y(214)}`, 3, '#b9c6cd'); }
  if ((l.outfit === 'shirt' || l.outfit === 'uniform') && front) { if (l.neck) fill(`M92,${Y(100)} H108 L112,${Y(190)} H88Z`, '#fbf4e4', 3); else line(`M100,${Y(112)} V${Y(182)}`, 3, dark(top, 0.45)); fill(`M86,${Y(103)} L99,${Y(114)} L88,${Y(122)}Z`, lite(top, 0.3), 2.6); fill(`M114,${Y(103)} L101,${Y(114)} L112,${Y(122)}Z`, lite(top, 0.2), 2.6); }
  if (l.outfit === 'uniform') { bar(60, 170, 80, 8, '#3c2a22'); if (front) { bar(95, 170, 10, 8, '#f0c850'); dot(115, Y(130), 5, '#f0c850'); } }
  if (l.outfit === 'apron' && view !== 'up') { fill(side ? `M100,${Y(124)} H124 V${Y(200)} H100Z` : `M84,${Y(122)} H116 L122,${Y(200)} H78Z`, acc, 3); }
  c.restore(); if (!['saree', 'kurta', 'suit', 'lab'].includes(l.outfit) || side) { c.lineWidth = 4.6; c.strokeStyle = INK; c.stroke(new Path2D(body)); }
  if (l.bag) { if (view === 'up' && l.bag !== 'sling') solid(l.bag === 'box' ? `M66,${Y(92)} H134 V${Y(164)} H66Z` : `M76,${Y(110)} Q100,${Y(98)} 124,${Y(110)} L126,${Y(166)} H74Z`, dark(acc, 0.1), 112); else if (l.bag === 'sling' && !side) { line(`M${front ? 122 : 78},${Y(110)} L${front ? 80 : 120},${Y(168)}`, 8, INK); line(`M${front ? 122 : 78},${Y(110)} L${front ? 80 : 120},${Y(168)}`, 4, dark(acc, 0.2)); if (front) solid(`M62,${Y(160)} H88 V${Y(186)} H62Z`, dark(acc, 0.1), 78); } else if (front) for (const x of [82, 118]) { line(`M${x},${Y(108)} V${Y(152)}`, 10, INK); line(`M${x},${Y(108)} V${Y(152)}`, 5.5, dark(acc, 0.2)); } }
  if (l.badge && front) { line(`M88,${Y(108)} L100,${Y(140)} L112,${Y(108)}`, 3.4, acc); fill(`M92,${Y(138)} H108 V${Y(158)} H92Z`, '#fbfaf4', 3); }
  if (side) arm(-1, false);
  /* neck and the cloth around it */
  if (view !== 'up') limb([[100, Y(98)], [100, Y(108)]], 13, shade);
  if (l.neck) { if (front) { fill(`M80,${Y(103)} Q100,${Y(124)} 120,${Y(103)} L124,${Y(115)} Q112,${Y(126)} 106,${Y(127)} L112,${Y(160)} L98,${Y(163)} L94,${Y(127)} Q84,${Y(124)} 76,${Y(115)}Z`, l.neck, 4); line(`M80,${Y(111)} Q100,${Y(129)} 121,${Y(110)} M98,${Y(140)} L108,${Y(138)} M100,${Y(152)} L110,${Y(150)}`, 2.4, '#fff4dc'); } else { fill(`M${side ? 82 : 76},${Y(102)} Q100,${Y(94)} ${side ? 118 : 124},${Y(102)} L${side ? 118 : 126},${Y(116)} Q100,${Y(124)} ${side ? 82 : 74},${Y(116)}Z`, l.neck, 4); line(`M80,${Y(110)} Q100,${Y(117)} 120,${Y(110)}`, 2.4, '#fff4dc'); } }

  /* head: the shapes are the ones from the big faces, made smaller */
  c.save(); c.translate(100, Y(63)); c.scale(0.47, 0.47); const ink = 9, H = l.hairStyle, hat = H === 'turban' || H === 'helmet' || H === 'cap', hi = lite(hair, 0.28);
  const faceD = lady || l.small ? 'M-76,-24 C-80,38 -56,78 -10,104 Q0,109 10,104 C56,78 80,38 76,-24 C76,-104 -76,-104 -76,-24Z' : 'M-76,-24 C-79,30 -68,70 -28,98 Q0,111 28,98 C68,70 79,30 76,-24 C76,-104 -76,-104 -76,-24Z';
  const curls = (all = CURLS) => { for (const [x, y, r] of all) { dot(x, y, r + 5, INK); } for (const [x, y, r] of all) dot(x, y, r, hair); for (const [x, y] of all.slice(1, 6)) line(`M${x - 9},${y - 4} q9,-12 18,0`, 6, hi); };
  const plait = (x: number, y: number) => { for (let i = 0; i < 4; i++) { dot(x, y + i * 38, 25 - i * 2, INK, 28); dot(x, y + i * 38, 18 - i * 2, hair, 21); } fill(`M${x - 13},${y + 138} H${x + 13} V${y + 152} H${x - 13}Z`, acc, 6); };
  const hood = side ? 'M70,-20 C84,-150 -100,-160 -100,-10 L-96,16 Q-20,-20 72,-22Z' : 'M-92,-14 C-114,-158 114,-158 92,-14 Q0,-50 -92,-14Z';
  const cover = () => { if (H === 'turban') { c.save(); c.translate(0, -4); c.scale(1, 0.8); solid(side ? 'M78,-26 C96,-160 -20,-186 -66,-150 C-112,-126 -114,-40 -92,10 Q-10,-46 78,-26Z' : 'M-92,-18 C-122,-150 -40,-184 4,-178 C70,-184 122,-140 92,-18 Q0,-56 -92,-18Z', acc, 20); line('M-84,-54 Q-10,-150 80,-112 M-74,-30 Q10,-116 90,-72', 8, dark(acc, 0.32)); c.restore(); } else { solid(hood, acc, 24); if (H === 'cap') { if (side) fill('M40,-40 Q110,-48 126,-26 Q90,-14 40,-18Z', dark(acc, 0.25), ink); else if (front) fill('M-90,-28 Q0,-60 90,-28 Q104,-6 82,-4 Q0,-32 -82,-4 Q-104,-6 -90,-28Z', dark(acc, 0.25), ink); } else if (H === 'helmet') { if (!side) fill('M-14,-124 H14 V-42 H-14Z', '#fbf6ea', 6); line(side ? 'M-60,-8 L70,-26' : front ? 'M-80,-26 Q0,-54 80,-26' : 'M-86,-10 Q0,-40 86,-10', 12, '#2b2c3a'); } } };
  if (view === 'up') {
    if (H === 'long') fill('M-90,-10 C-112,-138 112,-138 90,-10 C104,60 98,120 86,150 Q0,166 -86,150 C-98,120 -104,60 -90,-10Z', hair, ink);
    else { for (const k of [-1, 1]) { dot(k * 78, 18, 18, INK, 25); dot(k * 78, 18, 11, k < 0 ? skin : shade, 18); } fill(faceD, skin, ink); if (H === 'curly') { curls([[-60, 20, 34], [0, 36, 40], [60, 20, 34], [-34, -20, 44], [34, -20, 44], ...CURLS]); }
      else if (H === 'bald') fill('M-82,-14 Q0,14 82,-14 C88,50 60,76 0,78 C-60,76 -88,50 -82,-14Z', hair, ink); else if (H === 'spiky') fill('M-80,34 C-92,4 -96,-24 -88,-52 L-108,-70 L-84,-86 L-94,-116 L-58,-110 L-50,-142 L-20,-120 L6,-152 L22,-122 L56,-138 L56,-108 L92,-108 L80,-82 L104,-62 L86,-46 C94,-14 92,10 80,34 L64,58 L48,46 L30,72 L10,52 L-8,74 L-26,52 L-46,68 L-60,46Z', hair, ink);
      else if (H === 'scarf') fill('M-100,60 C-124,-150 124,-150 100,60 Q96,150 60,170 Q0,184 -60,170 Q-96,150 -100,60Z', acc, ink); else fill('M-84,30 C-108,-132 108,-132 84,30 Q72,74 0,80 Q-72,74 -84,30Z', hair, ink); }
    if (H !== 'scarf' && !hat && H !== 'bald') line('M-54,-76 Q-30,-104 4,-100', 8, hi); if (H === 'bun') { dot(0, -92, 47, INK); dot(0, -92, 39, hair); line('M-22,-98 Q0,-122 22,-98', 7, hi); } if (H === 'braid') plait(0, 74); if (H === 'pony') { fill('M-22,-40 Q-40,50 -14,110 H14 Q40,50 22,-40Z', hair, ink); fill('M-24,-52 H24 V-30 H-24Z', acc, 7); } if (hat) cover();
  } else if (side) {
    if (H === 'long') fill('M20,-110 C-120,-136 -118,40 -92,146 Q-40,160 -14,140 L0,0Z', hair, ink); if (H === 'pony') { fill('M-60,-60 C-140,-60 -138,40 -116,96 Q-86,60 -70,-10Z', hair, ink); fill('M-78,-62 H-52 V-28 H-78Z', acc, 7); } if (H === 'bun') { dot(-84, -44, 43, INK); dot(-84, -44, 35, hair); } if (H === 'braid') plait(-70, 60);
    fill('M-62,-40 C-60,-110 60,-116 72,-40 L70,-10 L88,22 L74,32 C76,62 58,94 22,102 C-20,108 -62,70 -62,10Z', skin, ink); c.save(); c.clip(new Path2D('M-62,-40 C-60,-110 60,-116 72,-40 L70,-10 L88,22 L74,32 C76,62 58,94 22,102 C-20,108 -62,70 -62,10Z')); c.fillStyle = 'rgba(58,16,48,.16)'; c.fillRect(-100, -120, 78, 260); c.restore();
    if (l.beard) fill('M-34,24 C-10,40 20,36 34,52 Q56,46 76,50 C74,84 52,106 20,108 C-16,106 -40,70 -34,24Z', hair, 6);
    eyeAt(46, 0.8); if (l.stars) { line('M-30,0 H40', 8, '#26202c'); fill(star(48, 6, 34), l.stars, 6); } line('M54,66 Q64,66 72,60', 6, dark(skin, 0.6)); if (l.moustache) line('M46,52 Q62,44 80,54', 13, hair); if (l.mask) fill('M20,32 Q60,20 80,36 L70,86 Q40,92 22,74Z', '#dcecf0', 6);
    if (H === 'curly') curls([[-66, 24, 28], [-84, -10, 30], [-82, -50, 32], [-56, -88, 34], [-14, -106, 34], [28, -98, 32], [56, -66, 26], [-40, -30, 40], [-30, -66, 40], [12, -76, 34]]); else if (H === 'bald') fill('M-62,-34 C-96,-10 -84,50 -44,60 L-30,10Z', hair, ink); else if (H === 'scarf') fill('M56,-40 C40,-140 -112,-140 -104,20 Q-104,120 -70,160 H20 Q44,130 26,100 C-24,80 -20,-20 56,-40Z', acc, ink);
    else fill(H === 'spiky' ? 'M74,-32 L88,-66 L66,-74 L74,-112 L38,-106 L30,-142 L2,-120 L-22,-146 L-38,-114 L-74,-124 L-72,-92 L-108,-84 L-92,-52 L-114,-26 L-92,-10 C-90,20 -80,42 -62,60 L-44,54 L-38,18 L-22,26 L-16,-12 L4,8 L12,-32 L32,-10 L42,-44 L58,-22Z' : 'M76,-26 C82,-112 20,-134 -34,-126 C-108,-116 -112,-20 -78,52 L-48,58 L-40,16 L-22,20 L-14,-24 C14,-26 46,-40 58,-60 L66,-24Z', hair, ink);
    if (!hat && H !== 'scarf' && H !== 'bald' && H !== 'curly') line('M-66,-70 Q-44,-102 -6,-104', 8, hi); if (!['scarf', 'long'].includes(H)) { dot(-26, 22, 19, INK, 25); dot(-26, 22, 12, skin, 18); } if (hat) cover();
  } else {
    if (H === 'long' || H === 'pony') fill('M-92,0 C-112,-134 112,-134 92,0 C112,70 100,130 84,144 H-84 C-100,130 -112,70 -92,0Z', hair, ink); if (H === 'bun') { dot(16, -122, 46, INK); dot(16, -122, 38, hair); } if (H === 'braid') plait(92, 62);
    if (H !== 'scarf') for (const k of [-1, 1]) { dot(k * 78, 18, 18, INK, 25); dot(k * 78, 18, 11, k < 0 ? skin : shade, 18); } fill(faceD, skin, ink); c.save(); c.clip(new Path2D(faceD)); c.fillStyle = 'rgba(58,16,48,.17)'; c.fill(new Path2D('M-90,-110 H90 V-22 Q40,-44 0,-22 Q-44,-46 -90,-6Z')); c.fill(new Path2D('M50,-60 Q60,60 0,112 H100 V-60Z')); if (lady || l.small) { c.fillStyle = 'rgba(232,96,74,.4)'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 50, 46, 15, 9, 0, 0, 7); c.fill(); } } c.restore();
    if (l.beard) fill('M-76,12 C-66,58 -40,46 -26,52 Q0,42 26,52 C40,46 66,58 76,12 C76,70 50,108 0,110 C-50,108 -76,70 -76,12Z', hair, 6); if (l.stubble) { c.globalAlpha = 0.17; fill('M-72,30 C-54,52 -34,46 -22,44 Q0,38 22,44 C34,46 54,52 72,30 C68,72 44,104 0,106 C-44,104 -68,72 -72,30Z', hair, 0); c.globalAlpha = 1; }
    eyeAt(-36, 1); eyeAt(36, 1); line('M-2,36 l7,8 l-7,3', 5, dark(skin, 0.5)); line('M-15,66 Q0,76 15,66', 7, dark(skin, 0.65)); if (l.moustache) line('M-34,58 Q-14,44 0,52 Q14,44 34,58', 12, hair); if (l.bindi) dot(0, -22, 8, '#c4283a');
    if (l.stars) { line('M-10,4 H10', 8, '#26202c'); for (const k of [-1, 1]) { fill(star(k * 38, 6, 38), l.stars, 6); line(`M${k * 38 - 10},0 l8,-9`, 5, '#fff'); } }
    if (l.glasses) { for (const k of [-1, 1]) { c.beginPath(); c.roundRect(k * 36 - 29, -20, 58, 54, 18); c.lineWidth = 8; c.strokeStyle = '#26202c'; c.stroke(); } line('M-8,2 H8', 8, '#26202c'); } if (l.mask) fill('M-62,32 Q0,14 62,32 L56,78 Q0,110 -56,78Z', '#dcecf0', 7);
    if (H === 'curly') curls(); else if (H === 'scarf') { c.fillStyle = acc; const q = new Path2D('M-100,60 C-124,-150 124,-150 100,60 Q92,140 30,160 H-30 Q-92,140 -100,60Z M-70,-8 C-74,44 -52,84 -10,106 Q0,110 10,106 C52,84 74,44 70,-8 C60,-70 -60,-70 -70,-8Z'); c.fill(q, 'evenodd'); c.lineWidth = ink; c.strokeStyle = INK; c.stroke(q); } else if (!hat) { fill(FRINGE[H] ?? BANGS, hair, ink); if (H !== 'bald') line('M-54,-80 Q-30,-104 2,-100', 8, hi); } else cover();
    if (l.phones) { line('M-88,0 C-112,-170 112,-170 88,0', 16, '#26283a'); for (const k of [-1, 1]) fill(`M${k * 92 - 15},-16 h30 v60 h-30Z`, '#33354a', 7); }
  }
  function eyeAt(x: number, w: number) {
    c.save(); c.translate(x, 8); c.scale(w, 1); dot(0, 0, 21, '#fffaf2', lady ? 24 : 21); dot(1, 1, 16, dark(l.iris ?? '#8a4a1c', 0.62), 20); dot(1, 9, 11, l.iris ?? '#8a4a1c', 9); dot(1, 1, 7, '#170a12', 10); dot(-6, -7, 6, '#ffffff', 7); dot(7, 9, 3, '#ffffff'); line(lady ? 'M-24,-4 Q-16,-27 2,-27 Q20,-26 26,-8 L32,-14' : 'M-24,-6 Q-16,-26 2,-26 Q18,-25 25,-8', 9, INK); c.restore();
    line(`M${x - 20},-38 Q${x},-47 ${x + 20},-39`, lady ? 6 : 10, dark(hair, 0.1));
  }
  c.restore(); c.restore();
}

/** `sharp` is for people you see up close. 4 columns (stand, step, stand, step) by 3 rows (down, up, side facing right). */
export function spriteSheet(look: Look, sharp = 1) {
  const cv = document.createElement('canvas'); cv.width = SPRITE_W * 4 * sharp; cv.height = SPRITE_H * 3 * sharp; const c = cv.getContext('2d')!; c.scale(sharp, sharp);
  (['down', 'up', 'side'] as const).forEach((view, row) => { for (let f = 0; f < 4; f++) { c.save(); c.beginPath(); c.rect(f * SPRITE_W, row * SPRITE_H, SPRITE_W, SPRITE_H); c.clip(); c.translate(f * SPRITE_W, row * SPRITE_H); c.scale(0.64, 0.64); person(c, look, view, f); c.restore(); } });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.repeat.set(1 / 4, 1 / 3); return t;
}

const faces = new Map<string, string>();
/** Head and shoulders for conversations and lists. */
export function portrait(look: Look, mood: Mood = 'calm') { const k = JSON.stringify(look) + mood; let u = faces.get(k); if (!u) faces.set(k, (u = face(look, mood))); return u; }
