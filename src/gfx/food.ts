import * as THREE from 'three';

/** Everything you can eat or sell: a small drawing for lists, and a real plate for the shelf. */
const INK = '#3a1d18', E = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const plate = (c = '#dfe4ea') => `<ellipse cx="32" cy="49" rx="28" ry="9" fill="#9aa3ad" ${E}/><ellipse cx="32" cy="46.5" rx="28" ry="9" fill="${c}" ${E}/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}" ${E}/>`, o = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${E}/>`, l = (d: string, c: string, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const cup = (tea: string, extra = '') => p('M14,18 H50 L44,54 Q32,60 20,54Z', '#c9713f') + o(32, 18, 18, 6, tea) + l('M20,26 L23,48', '#e59a68', 3) + l('M26,8 q4,-5 0,-7 M36,9 q4,-5 0,-8', '#b99', 2) + extra;
const samosa = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M0,-20 Q14,-4 18,14 Q0,22 -18,14 Q-14,-4 0,-20Z', '#dd9a3c')}${l('M-10,8 Q0,14 10,8 M-2,-10 L-8,4', '#f3c274', 2.4)}</g>`;
const bun = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-19,10 H19 Q21,16 14,17 H-14 Q-21,16 -19,10Z', '#e8b56c')}${p('M-20,4 Q-20,-15 0,-15 Q20,-15 20,4Z', '#c9782e')}${l('M-10,-6 Q-4,-11 4,-10', '#eeb06a', 2.6)}</g>`;
const tray = (n: number) => p('M4,34 H60 L56,48 H8Z', '#c2c9d2') + Array.from({ length: Math.min(n, 5) }, (_, i) => { const w = 48 / Math.min(n, 5), x = 8 + i * w; return p(`M${x + 1},20 H${x + w - 1} L${x + w - 3},37 H${x + 3}Z`, '#c9713f'); }).join('');
const ART: Record<string, string> = {
  'm-biscuit': plate() + o(23, 41, 13, 6, '#d9a052') + o(23, 36, 13, 6, '#e9b768') + o(41, 40, 13, 6, '#e0a95a') + o(33, 29, 13, 6, '#f0c47c') + [[28, 28], [33, 30], [38, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${INK}"/>`).join(''),
  'm-samosa': plate() + samosa(20, 34) + samosa(43, 33) + samosa(32, 27, 0.95), samosa: plate() + samosa(32, 32, 1.15), 'm-maska': plate() + bun(32, 30, 1.15) + p('M14,34 H50 L48,41 Q32,45 16,41Z', '#ffe06a'), 'm-vada': plate() + bun(32, 30, 1.2) + o(32, 37, 17, 6, '#e08a26') + p('M46,38 Q58,34 58,22 Q52,30 42,33Z', '#4d9a3a'),
  'm-jalebi': plate() + ['#e8741a', '#ff9d2e'].map((c, i) => l('M32,33 q5,-5 8,1 q2,9 -9,9 q-13,-1 -12,-11 q3,-12 16,-11 q15,3 13,16', c, 7 - i * 4)).join(''), jalebi: ['#a84a10', '#ff9d2e'].map((c, i) => l('M32,33 q5,-6 9,1 q2,11 -10,11 q-15,-1 -14,-13 q3,-14 18,-13 q18,3 15,19', c, 9 - i * 4)).join(''),
  banana: p('M12,20 Q18,48 50,46 Q56,44 54,39 Q30,40 20,16 Q14,14 12,20Z', '#f5d53c') + l('M18,24 Q26,42 48,43', '#c79a1c', 2), thali: plate('#e8ecf0') + o(20, 43, 8, 4, '#d8941c') + o(44, 43, 8, 4, '#7ba23c') + o(32, 38, 10, 5, '#fffaf0') + o(33, 49, 9, 4, '#c9502a'), coconut: o(32, 34, 21, 22, '#6aa84a') + o(32, 19, 12, 5, '#f7f3e6') + l('M34,20 L46,4', '#d9483a', 4),
  poha: plate() + p('M10,45 Q14,24 32,24 Q50,24 54,45 Q32,52 10,45Z', '#f3cf45') + l('M22,36 h3 M34,32 h3 M42,40 h3 M28,42 h3', '#3f8a35', 3) + o(38, 40, 3, 2.4, '#b8652c') + o(26, 32, 3, 2.4, '#b8652c'), dosa: plate() + p('M2,40 Q30,22 62,30 Q64,38 58,41 Q30,38 6,48 Q0,46 2,40Z', '#dc9a42') + l('M12,40 Q34,29 54,34', '#f2c57c', 2.4) + o(18, 51, 6, 3, '#f7f7ef') + o(32, 52, 6, 3, '#5c9c42'),
  biryani: p('M6,32 H58 Q56,56 32,57 Q8,56 6,32Z', '#b05a30') + p('M6,32 Q14,14 32,13 Q50,14 58,32 Q32,39 6,32Z', '#f3c04c') + o(32, 23, 8, 6, '#fffdf4') + o(32, 23, 3.6, 3, '#f0a020') + l('M16,28 h4 M44,27 h4 M22,20 h3 M41,19 h3', '#a34a1c', 2.6), kulfi: p('M22,42 L20,14 Q32,2 44,14 L42,42Z', '#f3e3b4') + l('M26,14 v22 M36,12 v24', '#cdb272', 2) + p('M29,42 H35 V58 H29Z', '#c99a5c'),
  laddoo: o(22, 40, 14, 13, '#eab22c') + o(43, 41, 14, 13, '#e2a520') + o(32, 25, 14, 13, '#f3c040') + l('M27,20 h1 M35,24 h1 M30,29 h1 M20,37 h1 M44,38 h1', '#fff0b8', 3), lassi: p('M16,12 H48 L43,58 H21Z', '#f7f0dc') + o(32, 12, 16, 5, '#fffdf4') + l('M36,12 L44,-1', '#d9483a', 4),
  plain: cup('#a5602c'), adrak: cup('#b8762a', p('M40,46 q8,-8 14,-2 q6,4 0,10 q-10,4 -14,-8Z', '#d9b06a')), elaichi: cup('#a9743a', o(46, 50, 9, 5, '#86a84c')), masala: cup('#8c4722', l('M40,44 L56,56 M54,44 L42,58', '#6b2f16', 5)), kesar: cup('#e8941c', l('M42,42 L54,56 M52,42 L46,58 M42,52 L58,48', '#d8341c', 2.4)),
  ting: p('M12,16 Q12,10 18,10 H46 Q52,10 52,16 V50 Q52,56 46,56 H18 Q12,56 12,50Z', '#2f6bb0') + o(32, 26, 11, 11, '#1c2d48') + o(32, 26, 4, 4, '#8fc1f0') + `<rect x="21" y="42" width="22" height="8" rx="2" fill="#fff"/>`,
};
const kept = new Map<string, string>();
export function foodUrl(id: string) { const n = /^tray(\d+)$/.exec(id), art = n ? tray(+n[1]) : ART[id]; if (!art) return ''; let u = kept.get(id); if (!u) kept.set(id, (u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${art}</svg>`)}`)); return u; }

/* ---------- on the shelf ---------- */

const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (color: string, roughness = 0.6, metalness = 0) => { let m = mats.get(color); if (!m) mats.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness }))); return m; };
const steel = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.074, 0.012], [0.078, 0.013], [0.072, 0.016], [0.05, 0.005], [0, 0.005]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
const ball = new THREE.SphereGeometry(1, 20, 14), disc = new THREE.CylinderGeometry(0.026, 0.026, 0.008, 22), wedge = new THREE.SphereGeometry(1, 3, 10);
/** One plate of a snack, about 15 cm wide. */
export function dish(id: string): THREE.Group {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(...s); q.rotation.set(...r); q.castShadow = true; q.receiveShadow = true; g.add(q); };
  add(steel, mat('#c8ced6', 0.28, 0.85), 0, 0, 0); const crust = mat('#d08a34', 0.55), bread = mat('#b8692a', 0.5), crumb = mat('#ecc587', 0.8);
  if (id === 'm-biscuit') for (let i = 0; i < 9; i++) { const a = (i % 3) * 2.094 + Math.floor(i / 3) * 0.5; add(disc, mat(i % 2 ? '#dba455' : '#e8b768', 0.8), Math.cos(a) * 0.028, 0.011 + Math.floor(i / 3) * 0.0095, Math.sin(a) * 0.028, [1, 1, 1], [0.05, i, 0.04]); }
  if (id === 'm-samosa') for (const [x, y, z, r] of [[-0.03, 0.026, 0.02, 0.3], [0.033, 0.026, 0.016, 1.4], [0, 0.026, -0.032, 2.4], [0.002, 0.058, 0.004, 0.9]]) add(wedge, crust, x, y, z, [0.033, 0.03, 0.033], [0.1, r, 0.12]);
  if (id === 'm-maska' || id === 'm-vada') for (const x of [-0.034, 0.034]) { const v = id === 'm-vada'; add(ball, crumb, x, 0.018, 0, [0.033, 0.012, 0.042]); if (v) { add(ball, mat('#e0861f', 0.7), x, 0.034, 0.006, [0.026, 0.016, 0.034]); add(ball, mat('#3f8f33', 0.35), x + 0.012, 0.047, 0.042, [0.006, 0.006, 0.022], [0.3, 0.5, 0]); } else add(new THREE.BoxGeometry(0.052, 0.009, 0.066), mat('#ffdf62', 0.35), x, 0.031, 0); add(ball, bread, x, v ? 0.05 : 0.04, -0.002, [0.034, 0.024, 0.043]); }
  if (id === 'm-jalebi') for (let k = 0; k < 4; k++) { const pts = Array.from({ length: 40 }, (_, i) => { const a = i * 0.42 + k, r = 0.005 + i * 0.00068; return new THREE.Vector3(Math.cos(a) * r, Math.sin(i * 1.3) * 0.0016, Math.sin(a) * r); }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0045, 7), mat('#ff8a14', 0.16), [-0.03, 0.03, 0.002, 0][k], 0.013 + (k > 2 ? 0.011 : k * 0.001), [0.018, 0.02, -0.03, 0.006][k]); }
  return g;
}
/** The shelf at the back of the counter, and the box that says who paid. */
export function shelf(w: number) {
  const g = new THREE.Group(), wood = mat('#8a5128', 0.75), dark = mat('#5c3218', 0.8), add = (x: number, y: number, z: number, a: number, b: number, c: number, m: THREE.Material) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); };
  add(0, 0, 0, w, 0.016, 0.17, wood); add(0, 0.014, -0.08, w, 0.03, 0.01, dark); for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) for (const z of [-0.07, 0.07]) add(x, -0.12, z, 0.018, 0.24, 0.018, dark); return g;
}
export function soundBox() {
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.105, 0.045), mat('#2f6bb0', 0.35)), ring = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 26).rotateX(Math.PI / 2), mat('#16233a', 0.6)), tag = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.018), mat('#ffffff', 0.6)), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshStandardMaterial({ color: '#7dffa0', emissive: '#30ff70', emissiveIntensity: 1.6 }));
  box.position.y = 0.0525; ring.position.set(0, 0.066, 0.023); tag.position.set(0, 0.02, 0.0232); lamp.position.set(0.032, 0.095, 0.023); g.add(box, ring, tag, lamp); box.castShadow = true; g.rotation.y = -0.25; return g;
}
