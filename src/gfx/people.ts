import { critterSvg, star } from './critter';
import type { Look } from './sprites';

/** People as ink and flat colour: the big faces in the story and in conversations. The walking figures in sprites.ts use the same hair shapes. */
export type Feel = 'soft' | 'happy' | 'laugh' | 'shock' | 'sad' | 'angry' | 'smirk' | 'fire';
export const INK = '#2a1418';
export const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export const dark = (c: string, t = 0.28) => mix(c, '#3a1030', t), lite = (c: string, t = 0.3) => mix(c, '#fff2d8', t);
export const rnd = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const p = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`, line = (d: string, w = 4, c = INK, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const EDGE = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;

/** Hair seen from the front, for a face that is 152 wide. */
export const FRINGE: Partial<Record<Look['hairStyle'], string>> = {
  spiky: 'M-84,26 C-90,4 -94,-24 -88,-52 L-108,-70 L-84,-86 L-94,-116 L-58,-110 L-50,-142 L-20,-120 L6,-152 L22,-122 L56,-138 L56,-108 L92,-108 L80,-82 L104,-62 L86,-46 C92,-20 90,6 84,26 L76,-6 L66,-38 L50,-18 L40,-54 L20,-26 L6,-60 L-14,-28 L-30,-58 L-46,-20 L-62,-42 L-74,-4Z',
  short: 'M-83,22 C-104,-112 -52,-132 4,-128 C62,-130 102,-104 83,22 L76,-14 C74,-40 62,-56 42,-62 C10,-50 -28,-52 -54,-64 C-68,-50 -74,-32 -76,-12Z',
  side: 'M-84,20 C-108,-100 -50,-136 6,-130 C74,-134 104,-84 84,20 L77,-14 C76,-38 68,-52 54,-62 C22,-28 -28,-30 -50,-68 C-66,-54 -74,-34 -77,-10Z',
  wavy: 'M-86,26 C-114,-14 -112,-66 -84,-88 C-86,-128 -42,-148 -10,-130 C18,-154 68,-142 78,-108 C108,-92 110,-34 86,26 L78,-6 C72,-32 60,-44 42,-32 C30,-60 8,-56 -4,-32 C-20,-60 -44,-54 -52,-28 C-66,-40 -74,-22 -78,0Z',
  slick: 'M-84,6 C-104,-128 104,-128 84,6 L74,-18 C70,-52 40,-66 8,-50 L0,-34 L-8,-50 C-40,-66 -70,-52 -74,-18Z',
  bald: 'M-84,14 Q-92,-34 -70,-44 L-74,14Z M84,14 Q92,-34 70,-44 L74,14Z',
  bun: 'M-84,14 C-104,-122 104,-122 84,14 C78,-26 50,-52 2,-66 C-50,-52 -78,-26 -84,14Z',
};
export const BANGS = 'M-88,30 C-108,-136 108,-136 88,30 L78,-6 L68,16 L60,-32 L40,-16 L32,-44 L8,-22 L-6,-48 L-26,-18 L-38,-40 L-58,2 L-66,-14 L-76,20Z';
export const CURLS: [number, number, number][] = [[-80, -4, 24], [-82, -42, 27], [-62, -80, 30], [-26, -104, 32], [18, -106, 32], [58, -84, 30], [82, -46, 27], [80, -6, 24], [-40, -58, 22], [2, -66, 24], [42, -58, 22]];
const LADY = ['braid', 'bun', 'long', 'pony', 'scarf'];
/** Grey hair means a few lines on the face. */
export const isOld = (hair: string) => parseInt(hair.slice(1, 3), 16) > 130;
let ids = 0;

function eye(side: number, turn: number, feel: Feel, iris: string, skin: string, lady: boolean) {
  const far = side * turn > 0 ? 0.86 : 1, x = side * 34 + turn * 15, k = `transform="translate(${x} 10) scale(${side * far} 1)"`;
  if (feel === 'happy' || feel === 'laugh') return `<g ${k}>${line('M-19,8 Q-2,-17 19,5', 7)}${lady ? line('M17,3 L25,-3', 4) : ''}</g>`;
  const wide = feel === 'shock', id = `e${ids++}`, white = wide ? 'M-20,2 Q-17,-25 2,-26 Q19,-24 21,0 Q16,25 0,25 Q-16,24 -20,2Z' : 'M-19,3 Q-16,-17 2,-18 Q18,-17 20,-1 Q15,20 0,20 Q-14,19 -19,3Z', s = wide ? 0.5 : 1;
  const lid = feel === 'angry' || feel === 'fire' ? 'M-30,2 L26,-14 L26,-34 L-30,-34Z' : feel === 'smirk' ? 'M-26,-3 L26,-3 L26,-32 L-26,-32Z' : feel === 'sad' ? 'M-24,-24 L26,-4 L28,-30 L-24,-30Z' : '';
  return `<g ${k}><clipPath id="${id}"><path d="${white}"/></clipPath><path d="${white}" fill="#fffaf2"/><g clip-path="url(#${id})"><g class="look"><g transform="scale(${s})"><ellipse cx="1" cy="1" rx="14.5" ry="18" fill="${dark(iris, 0.55)}"/><ellipse cx="1" cy="6" rx="11.5" ry="12" fill="${iris}"/><ellipse cx="1" cy="10" rx="7" ry="5.5" fill="${lite(iris, 0.55)}"/><ellipse cx="1" cy="0" rx="5" ry="8" fill="#170a12"/></g><ellipse cx="${-4 * side}" cy="-7" rx="4.4" ry="6" fill="#fff"/><circle cx="${5 * side}" cy="8" r="2.4" fill="#fff"/></g><path d="M-22,-24 H24 V-10 Q0,-17 -22,-6Z" fill="#6a3f4a" opacity=".35"/>${lid ? p(lid, dark(skin, 0.16)) : ''}</g>`
    + (feel === 'angry' || feel === 'fire' ? p('M-24,5 L24,-12 L27,-5 Q4,-6 -20,8Z', INK) : feel === 'smirk' ? p('M-23,1 Q0,-7 26,-6 L25,0 Q2,-1 -20,4Z', INK) : feel === 'sad' ? p('M-21,-12 Q2,-15 25,4 L21,5 Q2,-8 -20,-8Z', INK) : p(wide ? 'M-23,3 Q-19,-30 2,-31 Q20,-29 26,-5 L20,-3 Q15,-25 2,-25 Q-14,-24 -23,3Z' : 'M-23,5 Q-18,-22 2,-23 Q19,-22 27,-6 L20,-3 Q14,-16 2,-16 Q-13,-16 -23,5Z', INK))
    + (lady ? line('M22,-6 L30,-13', 3.5) : '') + line('M-8,22 Q4,24 13,17', 2.5, dark(skin, 0.6)) + '</g>';
}
function mouth(feel: Feel, turn: number) {
  const x = turn * 13, g = (s: string) => `<g transform="translate(${x} 62)">${s}</g>`, open = (d: string, teeth: string) => p(d, '#7a1f2b', EDGE) + p(teeth, '#fff') + '<ellipse cx="0" cy="17" rx="11" ry="5" fill="#e8737a"/>';
  switch (feel) {
    case 'happy': return g(open('M-24,-6 Q0,2 24,-6 Q18,24 0,24 Q-18,24 -24,-6Z', 'M-19,-3 Q0,3 19,-3 L17,4 Q0,8 -17,4Z')); case 'laugh': return g(open('M-34,-10 Q0,-2 34,-10 Q28,30 0,30 Q-28,30 -34,-10Z', 'M-29,-7 Q0,0 29,-7 L26,3 Q0,8 -26,3Z'));
    case 'shock': return g(`<ellipse cx="0" cy="6" rx="10" ry="15" fill="#7a1f2b" ${EDGE}/>`); case 'sad': return g(line('M-13,6 Q0,-5 13,6', 4)); case 'angry': return g(line('M-15,5 Q0,-3 15,3', 5)); case 'fire': return g(line('M-17,2 Q0,6 18,-4', 5));
    case 'smirk': return g(line('M-18,3 Q4,10 25,-8', 5) + line('M25,-8 l5,-3', 4)); default: return g(line('M-14,0 Q0,9 14,0', 4.5));
  }
}
export interface Pose { turn?: number; size?: number; old?: boolean; blush?: boolean; band?: boolean; tilt?: number }
/** One person, head and shoulders. `x, y` is the middle of the face. */
export function person(l: Look, feel: Feel, x: number, y: number, o: Pose = {}) {
  if (l.beast) return `<g transform="translate(${x} ${y}) scale(${(o.size ?? 1) * 1.45}) rotate(${o.tilt ?? 0}) translate(-100 ${l.beast === 'panda' ? -96 : -138})"><g class="breathe">${critterSvg(l, 'down', 0, feel !== 'soft')}</g></g>`;
  const t = o.turn ?? 0, s = o.size ?? 1, hs = l.hairStyle, lady = LADY.includes(hs) && !l.beard && !l.moustache, hair = l.hair, hl = lite(hair, 0.28), skin = l.skin, sh = dark(skin), top = l.top, acc = l.accent ?? '#e8a317', id = `f${ids++}`, old = o.old || isOld(hair), slick = hs === 'slick', brow = old ? dark(hair, 0.12) : dark(hair, 0.1), iris = l.iris ?? '#8a4a1c', hat = ['turban', 'helmet', 'cap'].includes(hs);
  const back = hs === 'braid' ? p('M-92,10 C-108,-130 108,-130 92,10 L80,60 L-80,60Z', hair, EDGE) + [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${96 + i * 5}" cy="${70 + i * 36}" rx="${23 - i * 1.6}" ry="25" fill="${hair}" ${EDGE}/>${line(`M${82 + i * 5},${64 + i * 36} q14,10 26,0`, 3, hl)}`).join('') + `<rect x="100" y="236" width="34" height="13" rx="6" fill="${acc}" ${EDGE}/>`
    : hs === 'bun' ? `<circle cx="${20 - t * 20}" cy="-122" r="42" fill="${hair}" ${EDGE}/>${line(`M${-6 - t * 20},-128 q26,-24 52,0`, 4, hl)}` + p('M-90,20 C-108,-130 108,-130 90,20 L70,70 L-70,70Z', hair, EDGE) : hs === 'long' || hs === 'pony' ? p('M-92,0 C-112,-134 112,-134 92,0 C112,70 100,120 84,130 L-84,130 C-100,120 -112,70 -92,0Z', hair, EDGE) : p('M-84,10 C-100,-120 100,-120 84,10 L66,50 L-66,50Z', hair, EDGE);
  const body = `<g transform="translate(0 -16)">${p('M-34,74 H34 V150 H-34Z', sh, EDGE)}${p('M-190,420 C-186,210 -150,156 -40,136 Q0,170 40,136 C150,156 186,210 190,420Z', top, EDGE)}${p('M60,146 C150,166 184,214 188,420 H96 C110,300 100,210 60,146Z', dark(top), 'opacity=".55"')}`
    + (l.outfit === 'coat' ? p('M-40,138 L0,250 L40,138 Q0,168 -40,138Z', '#f7f1e6', EDGE) + p('M-8,166 L8,166 L16,240 L0,262 L-16,240Z', acc, EDGE) + p('M-44,134 L-96,172 L-54,206 L-10,330 L0,258Z', dark(top, 0.15), EDGE) + p('M44,134 L96,172 L54,206 L10,330 L0,258Z', dark(top, 0.3), EDGE)
      : l.outfit === 'saree' ? p('M-60,142 C-130,160 -150,220 -150,420 H-20 C-10,290 40,200 96,152 L70,142 C20,200 -40,190 -60,142Z', dark(top, 0.12), EDGE) + line('M-22,420 C-10,290 42,204 98,156', 11, acc) : l.outfit === 'suit' ? p('M-52,140 C-104,152 -120,190 -112,420 H-62 C-72,260 -50,200 0,196 C50,200 72,260 62,420 H112 C120,190 104,152 52,140 Q0,196 -52,140Z', acc, EDGE)
      : l.outfit === 'dhoti' || l.outfit === 'kurta' ? p('M-46,132 Q0,176 46,132 L52,150 Q0,204 -52,150Z', dark(top, 0.2), EDGE) + p('M-13,176 H13 V300 H-13Z', acc, EDGE) + [204, 234, 264].map((y) => `<circle cx="0" cy="${y}" r="4" fill="#fff4dc"/>`).join('')
      : l.outfit === 'tee' ? p('M-46,132 Q0,190 46,132 L54,142 Q0,212 -54,142Z', dark(top, 0.3), EDGE) + p('M-190,300 Q0,266 190,300 V352 Q0,318 -190,352Z', acc, 'opacity=".95"')
      : l.outfit === 'lab' ? p('M-190,420 C-186,210 -150,156 -48,134 L-6,250 V420Z', '#f4f7f8', EDGE) + p('M190,420 C186,210 150,156 48,134 L6,250 V420Z', '#dde5ea', EDGE) + line('M-40,150 Q-60,240 -20,280 M40,150 Q56,220 44,260', 7, acc) + `<circle cx="44" cy="272" r="13" fill="${acc}" ${EDGE}/>`
      : l.outfit === 'vest' ? p('M-150,420 C-150,240 -130,170 -62,142 L-20,260 V420Z', '#f07a24', EDGE) + p('M150,420 C150,240 130,170 62,142 L20,260 V420Z', '#d8641a', EDGE) + p('M-118,420 V200 L-90,178 V420Z M118,420 V200 L90,178 V420Z', '#eaf07a')
      : p('M-44,132 L-6,176 L-46,198 L-72,146Z', lite(top, 0.25), EDGE) + p('M44,132 L6,176 L46,198 L72,146Z', lite(top, 0.12), EDGE) + (l.neck ? p('M-6,176 L6,176 L26,420 H-26Z', '#fbf4e4', EDGE) : line('M0,178 V420', 4, dark(top, 0.4)))
        + (l.outfit === 'uniform' ? p('M-160,176 L-84,150 L-80,170 L-164,200Z M160,176 L84,150 L80,170 L164,200Z', acc, EDGE) + `<circle cx="84" cy="236" r="15" fill="#f0c850" ${EDGE}/><rect x="-112" y="228" width="62" height="18" rx="4" fill="#2b2c42"/>` : ''))
    + (l.outfit === 'apron' ? p('M-70,146 L-52,140 L-46,230 H46 L52,140 L70,146 L84,420 H-84Z', acc, EDGE) : '') + (l.bag ? p('M-124,164 L-92,150 L-76,420 H-116Z M124,164 L92,150 L76,420 H116Z', dark(acc, 0.2), EDGE) : '')
    + (l.badge ? line('M-44,146 L-4,262 M44,146 L4,262', 6, acc) + `<rect x="-30" y="258" width="60" height="74" rx="7" fill="#fbfaf4" ${EDGE}/><rect x="-30" y="258" width="60" height="15" fill="${acc}"/>` : '')
    + (l.neck ? p('M-64,120 Q0,196 64,120 L86,152 Q50,196 22,206 L44,330 L4,344 L-14,212 Q-60,196 -86,152Z', l.neck, EDGE) + `<g stroke="#fff4dc" stroke-width="5" opacity=".75" fill="none"><path d="M-70,140 Q0,208 72,138 M-2,226 L30,218 M4,262 L36,254 M10,298 L42,290 M18,212 L34,328"/></g>` : '') + '</g>';
  const face = lady || l.small ? 'M-76,-24 C-80,38 -56,78 -10,104 Q0,109 10,104 C56,78 80,38 76,-24 C76,-104 -76,-104 -76,-24Z' : 'M-76,-24 C-79,30 -68,70 -28,98 Q0,111 28,98 C68,70 79,30 76,-24 C76,-104 -76,-104 -76,-24Z';
  const shine = line('M-52,-82 Q-30,-104 0,-102', 6, hl) + line('M28,-98 Q52,-90 64,-70', 6, hl);
  const fringe = hs === 'bald' ? p(FRINGE.bald!, hair, EDGE)
    : hs === 'turban' ? `<g transform="translate(0 -4) scale(1 .8)">${p('M-92,-20 C-122,-150 -40,-182 4,-176 C70,-182 122,-140 92,-20 Q50,-62 0,-34 Q-50,-62 -92,-20Z', acc, EDGE) + line('M-86,-56 Q-10,-150 82,-116 M-74,-34 Q10,-120 94,-78 M-60,-128 Q-10,-88 86,-46', 5, dark(acc, 0.3)) + p('M-20,-172 Q4,-206 30,-172 Q4,-156 -20,-172Z', lite(acc, 0.2), EDGE)}</g>`
    : hs === 'helmet' ? p('M-96,22 C-122,-160 122,-160 96,22 L78,10 V-28 H-78 V10Z', acc, EDGE) + p('M-86,-36 H86 V-20 H-86Z', '#2b2c3a', EDGE) + p('M-14,-126 H14 V-38 H-14Z', '#fbf6ea', EDGE)
    : hs === 'cap' ? p('M-86,-24 C-104,-140 104,-140 86,-24Z', acc, EDGE) + p('M-92,-30 Q0,-64 92,-30 Q108,-10 84,-6 Q0,-34 -84,-6 Q-108,-10 -92,-30Z', dark(acc, 0.25), EDGE) + line('M0,-110 V-60', 4, dark(acc, 0.35))
    : hs === 'scarf' ? p('M-100,60 C-124,-150 124,-150 100,60 Q92,130 30,150 H-30 Q-92,130 -100,60Z M-70,-8 C-74,44 -52,84 -10,106 Q0,110 10,106 C52,84 74,44 70,-8 C60,-70 -60,-70 -70,-8Z', acc, `fill-rule="evenodd" ${EDGE}`) + line('M-84,-40 Q-40,-104 30,-104', 5, lite(acc, 0.3))
    : hs === 'curly' ? CURLS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hair}" ${EDGE}/>`).join('') + CURLS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 3}" fill="${hair}"/>`).join('') + CURLS.slice(1, 7).map(([x, y]) => line(`M${x - 9},${y - 4} q9,-12 18,0`, 4, hl)).join('')
    : slick ? p(FRINGE.slick!, hair, EDGE) + line('M-50,-84 Q-20,-106 6,-60', 4, hl) + line('M20,-60 Q36,-100 66,-60', 4, hl) + line('M-66,-60 Q-52,-84 -34,-92', 4, hl)
    : hs === 'bun' ? p(FRINGE.bun!, hair, EDGE) + line('M-58,-60 Q-34,-88 -8,-84', 5, hl) + line('M24,-82 Q50,-76 64,-50', 5, hl)
    : hs === 'spiky' ? p(FRINGE.spiky!, hair, EDGE) + line('M-62,-84 L-50,-100 M-40,-92 L-24,-112 M-4,-94 L8,-116 M30,-90 L46,-106', 7, hl)
    : hs === 'short' || hs === 'side' || hs === 'wavy' ? p(FRINGE[hs]!, hair, EDGE) + shine
    : p(BANGS, hair, EDGE) + p('M-62,-64 Q-30,-94 10,-88 L4,-72 L-6,-80 L-22,-66 L-32,-76 L-50,-54Z', hl) + p('M24,-86 Q54,-78 66,-50 L54,-58 L48,-46 L38,-68Z', hl);
  const brows = [-1, 1].map((d) => { const bx = d * 34 + t * 15, a = feel === 'angry' || feel === 'fire' ? 9 : feel === 'sad' ? -9 : feel === 'smirk' ? (d > 0 ? -7 : 5) : 0, up = feel === 'shock' ? -12 : feel === 'happy' || feel === 'laugh' ? -7 : 0; return line(`M${bx - d * 19},${-24 + up + a} Q${bx},${-33 + up} ${bx + d * 21},${-25 + up - a}`, lady ? 5 : 8, brow); }).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="breathe">${body}<g transform="rotate(${o.tilt ?? 0} 0 100)">${back}<ellipse cx="${-77 + t * 6}" cy="18" rx="13" ry="20" fill="${skin}" ${EDGE}/><ellipse cx="${77 + t * 6}" cy="18" rx="13" ry="20" fill="${sh}" ${EDGE}/>`
    + `<clipPath id="${id}"><path d="${face}"/></clipPath><path d="${face}" fill="${skin}" ${EDGE}/><g clip-path="url(#${id})">${p('M-90,-110 H90 V-22 Q40,-44 0,-22 Q-44,-46 -90,-6Z', sh, 'opacity=".75"')}${p('M52,-60 Q60,60 0,112 H100 V-60Z', sh, 'opacity=".55"')}${o.blush !== false && (feel === 'happy' || feel === 'soft') && !slick ? `<ellipse cx="${-48 + t * 13}" cy="44" rx="15" ry="8" fill="#e8604a" opacity=".4"/><ellipse cx="${48 + t * 13}" cy="44" rx="15" ry="8" fill="#e8604a" opacity=".4"/>` : ''}${l.beard ? p('M-80,10 C-66,60 -40,46 -28,50 Q0,44 28,50 C40,46 66,60 80,10 L60,116 H-60Z', hair, 'opacity=".9"') : ''}${l.stubble ? `<path d="M-74,30 C-60,50 -36,46 -24,42 Q0,36 24,42 C36,46 60,50 74,30 L60,116 H-60Z" fill="${hair}" opacity=".16"/>` : ''}${old ? line('M-58,34 q-6,16 4,28 M58,34 q6,16 -4,28 M-26,-52 Q0,-58 26,-52', 3, dark(skin, 0.45)) : ''}${feel === 'shock' ? `<g opacity=".5">${[0, 1, 2, 3, 4].map((i) => line(`M${-62 + i * 11},-50 v${28 + (i % 2) * 14}`, 3, '#4a3a7a')).join('')}</g>` : ''}</g>`
    + eye(-1, t, feel, iris, skin, lady) + eye(1, t, feel, iris, skin, lady) + line(`M${t * 20 + 2},34 l${t < 0 ? -7 : 7},9 l${t < 0 ? 8 : -8},3`, 3, dark(skin, 0.55)) + mouth(feel, t)
    + (l.moustache ? p(slick ? `M${t * 14},50 Q${-14 + t * 14},44 ${-38 + t * 14},56 Q${-14 + t * 14},58 ${t * 14},55 Q${14 + t * 14},58 ${38 + t * 14},56 Q${14 + t * 14},44 ${t * 14},50Z` : `M${t * 14},46 Q${-20 + t * 14},38 ${-40 + t * 14},62 Q${-14 + t * 14},60 ${t * 14},57 Q${14 + t * 14},60 ${40 + t * 14},62 Q${20 + t * 14},38 ${t * 14},46Z`, hair) : '')
    + (slick ? p(`M${-9 + t * 13},88 Q${t * 13},82 ${9 + t * 13},88 L${t * 13},108Z`, hair) : '') + (hs === 'scarf' || hat ? '' : '') + fringe + brows
    + (l.bindi || (hs === 'braid' && !l.small) ? `<circle cx="${t * 17}" cy="-20" r="4.5" fill="#c4283a"/>` : '') + (l.stars ? [-1, 1].map((d) => p(star(d * 36 + t * 15, 6, 36), l.stars!, EDGE) + line(`M${d * 36 + t * 15 - 10},-2 l8,-9`, 5, '#fff')).join('') + line(`M${-6 + t * 15},5 h12`, 5, '#26202c') : '') + (l.glasses ? [-1, 1].map((d) => `<rect x="${d * 34 + t * 15 - 26}" y="-14" width="52" height="46" rx="17" fill="#fff" fill-opacity=".14" stroke="#26202c" stroke-width="5"/>`).join('') + line(`M${-8 + t * 15},4 h16`, 5, '#26202c') : '')
    + (l.mask ? p('M-62,30 Q0,12 62,30 L56,78 Q0,112 -56,78Z', '#dcecf0', EDGE) + line('M-48,48 H48 M-44,64 H44', 3, '#a9c4cc') : '') + (l.phones ? line('M-86,0 C-110,-168 110,-168 86,0', 13, '#26283a') + p('M-104,-14 h26 v58 h-26Z M78,-14 h26 v58 h-26Z', '#26283a', EDGE) : '') + (o.band ? p('M-86,-34 Q0,-74 86,-34 L84,-10 Q0,-50 -84,-10Z', '#c4283a', EDGE) + p('M84,-24 l40,-14 l-12,22 l26,16 l-50,-2Z', '#c4283a', EDGE) : '')
    + (feel === 'sad' ? `<path d="M${-46 + t * 15},32 q-11,17 0,20 q11,-3 0,-20Z" fill="#9adcf4" ${'stroke="#fff" stroke-width="1.5"'}/>` : '') + (hs === 'braid' || hs === 'long' ? p('M-88,6 Q-100,70 -80,120 Q-72,70 -70,6Z', hair, EDGE) : '') + (slick ? `<circle cx="-78" cy="38" r="5" fill="#f2c84a" ${EDGE}/>` : '') + `</g></g></g>`;
}

const FEEL = { calm: 'soft', happy: 'happy', push: 'smirk', worry: 'sad', sad: 'sad', cry: 'sad', angry: 'angry', shock: 'shock', shy: 'soft', tired: 'sad' } as const;
/** A face in a frame, as a picture address. */
export const face = (l: Look, mood: keyof typeof FEEL) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">${person(l, FEEL[mood], 158, l.small ? 170 : 150, { size: l.small ? 0.86 : 0.9, turn: 0.15 })}</svg>`)}`;
