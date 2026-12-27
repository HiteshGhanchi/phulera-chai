import type { Look } from './sprites';

/** Golu the panda and Tikona the samosa: a list of shapes, back to front, in a space 200 wide and 275 high with the feet at 266. The street, the phone and the story all draw the same list. */
export type Shape = [d: string, fill: string, ink?: number];
type View = 'down' | 'up' | 'side';
const el = (x: number, y: number, a: number, b = a) => `M${x - a},${y} a${a},${b} 0 1,0 ${2 * a},0 a${a},${b} 0 1,0 ${-2 * a},0Z`;
const INK = '#2a1418';

function panda(view: View, step: number, awake: boolean): Shape[] {
  const fur = '#fbf3e2', coal = '#3a3346', red = '#d9482f', green = '#3f8f5a', side = view === 'side', out: Shape[] = [], sway = step * 4;
  for (const k of [-1, 1]) out.push([el(100 + (side ? k * step * 14 : k * 25), 254 - (step === k ? 7 : 0), 21, 12), coal]);
  out.push([el(100, 188, 57, 58), fur]);
  // His lungi, checked, and always about to slip.
  out.push([`M45,196 Q100,216 155,196 Q160,226 146,248 Q100,258 54,248 Q40,226 45,196Z`, green], ['M50,212 Q100,232 150,212 L150,218 Q100,238 50,218Z M52,232 Q100,250 148,232 L147,238 Q100,256 53,238Z M76,206 l6,1 l-2,45 l-6,-1Z M120,207 l6,-1 l2,44 l-6,1Z', '#d6ecc0', 0]);
  if (side) out.push([`M92,150 Q${124 + sway},152 ${134 + sway},182 Q${128 + sway},198 ${114 + sway},192 Q102,176 84,172Z`, coal]);
  else for (const k of [-1, 1]) out.push([`M${100 + k * 40},142 Q${100 + k * 72},156 ${100 + k * 66},${190 + k * sway} Q${100 + k * 52},${204 + k * sway} ${100 + k * 44},188 Q${100 + k * 46},170 ${100 + k * 28},160Z`, coal]);
  // The towel round his neck.
  out.push([side ? 'M62,134 Q100,152 138,134 L136,152 Q100,168 64,152Z' : 'M56,132 Q100,160 144,132 L146,150 Q100,178 54,150Z', red]); if (view === 'down') out.push(['M112,156 l22,-4 l6,40 l-22,4Z', red], ['M117,178 l22,-4 M119,186 l22,-4', 'none', 2.6]);
  for (const k of side ? [-0.55, 0.3] : [-1, 1]) out.push([el(100 + k * 46, 46, 19), coal]);
  out.push([el(100, 92, 66, 54), fur]);
  if (view === 'up') return out;
  const eyes = side ? [118, 152] : [72, 128], nose = side ? 141 : 100;
  eyes.forEach((x, i) => { const w = side && i ? 9 : 17; out.push([el(x, 92, w, 20), coal, 0]); if (awake) out.push([el(x, 90, w * 0.52, 10), '#fffaf2', 0], [el(x + 1, 91, w * 0.3, 6), INK, 0], [el(x - 2, 87, 2.4), '#ffffff', 0]); else out.push([`M${x - w * 0.6},92 q${w * 0.6},8 ${w * 1.2},0`, 'none', 3.6]); });
  out.push([el(nose, 108, 8, 6), INK, 0], [`M${nose - 10},119 q5,7 10,0 q5,7 10,0`, 'none', 3.4]);
  if (!side) out.push([el(56, 112, 9, 6), '#f3a58c', 0], [el(144, 112, 9, 6), '#f3a58c', 0]);
  // A steel glass of chai. Nobody has ever seen it empty.
  const gx = side ? 126 + sway : 50, gy = 178; out.push([`M${gx - 11},${gy} h22 l-3,28 h-16Z`, '#d7dee6'], [`M${gx - 9},${gy + 2} h18 v5 h-18Z`, '#a5602c', 0]);
  return out;
}

function samosa(view: View, step: number, awake: boolean): Shape[] {
  const crust = '#e2a13c', deep = '#b8702a', side = view === 'side', out: Shape[] = [], lean = side ? 12 : 0;
  for (const k of [-1, 1]) { const x = 100 + (side ? k * step * 26 : k * 24), y = 252 - (step === k ? 14 : 0); out.push([`M${100 + k * (side ? 6 : 22) - 5},206 L${100 + k * (side ? 6 : 22) + 5},206 L${x + 5},${y} L${x - 5},${y}Z`, '#8a4a1c'], [`M${x - 14},${y + 12} q-2,-17 13,-17 q${side ? 24 : 15},1 ${side ? 23 : 15},17Z`, k > 0 ? '#38a08c' : '#2f8a78'], [`M${x - 10},${y + 7} h18`, 'none', 2.4]); }
  for (const k of side ? [1] : [-1, 1]) { const a = 100 + k * 58 + lean, up = 128 - k * step * 12; out.push([`M${100 + k * 46},168 Q${a + k * 8},162 ${a + k * 14},${up} l${k * 10},4 Q${a + k * 20},176 ${100 + k * 44},180Z`, deep]); }
  out.push([`M${100 + lean},50 Q${114 + lean},56 ${126 + lean * 0.7},92 L172,196 Q178,216 156,217 Q100,226 44,217 Q22,216 28,196 L${76 + lean * 0.7},90 Q${88 + lean},54 ${100 + lean},50Z`, crust]);
  // The pinched edge, and the blisters from the oil.
  out.push([`M36,203 q8,-10 16,1 q8,-10 16,1 q8,-9 16,2 q8,-10 16,1 q8,-10 16,0 q8,-10 16,-1 q8,-10 16,-2 q8,-10 14,-2`, 'none', 4]); for (const [x, y, r] of [[66, 176, 6], [136, 184, 7], [108, 78, 5], [146, 160, 4], [94, 196, 4]]) out.push([el(x, y, r, r * 0.8), '#f0c060', 0]); out.push([`M${132 + lean * 0.4},112 L164,194 L148,196 L${122 + lean * 0.4},112Z`, 'rgba(120,60,20,.28)', 0]);
  if (view === 'up') return out;
  const eyes = side ? [112, 143] : [80, 120]; eyes.forEach((x, i) => { const w = side && i ? 10 : 15; out.push([el(x, 134, w, 18), '#fffaf2', 4]); out.push([el(x + (side ? 3 : 0), awake ? 132 : 138, 5, 6), INK, 0], [`M${x - 11},${108 + (i ? 0 : 3)} q11,-9 22,${i ? 3 : -3}`, 'none', 5]); });
  const m = side ? 130 : 100; out.push([`M${m - 17},164 Q${m},156 ${m + 17},164 Q${m + 12},188 ${m},188 Q${m - 12},188 ${m - 17},164Z`, '#7a1f2b', 4], [`M${m - 8},182 q8,-8 16,0 q-8,8 -16,0Z`, '#5cb85a', 0]);
  return out;
}
export const critter = (l: Look, view: View, step: number, awake = true): Shape[] => (l.beast === 'panda' ? panda : samosa)(view, step, awake);
/** The same shapes as SVG. */
export const critterSvg = (l: Look, view: View, step: number, awake = true) => critter(l, view, step, awake).map(([d, f, ink = 4.6]) => `<path d="${d}" fill="${f}"${ink ? ` stroke="${INK}" stroke-width="${ink}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`).join('');
/** Star-shaped party glasses, one star for each eye. */
export const star = (x: number, y: number, r: number) => `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.56 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' L')}Z`;
