/** Opens every screen of the real game and looks for things that are cut off, squeezed or empty. For testing only. */
import { STORY } from '../src/game/story.ts';
import * as R from '../src/game/rules.ts';
import * as S from '../src/game/social.ts';
const z = (ms) => new Promise((r) => setTimeout(r, ms)), out = { bad: [], seen: 0 }, q = (s) => document.querySelector(s);
const shows = (e) => e.checkVisibility?.({ checkVisibilityCSS: true }) ?? true;
/** Anything that sticks out sideways, or words that do not fit their own box. */
export function look(name, root) {
  document.getAnimations().forEach((x) => { try { x.finish(); } catch { /* it never ends */ } });
  out.seen++; if (!root) { out.bad.push(`${name}: did not open`); return; }
  for (const e of root.querySelectorAll('button, input, p, b, h2, h3, span, li, img, canvas, time')) {
    if (!shows(e) || e.closest('svg')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const t = (e.textContent || e.alt || e.tagName).trim().slice(0, 30);
    if (r.right > innerWidth + 1.5 || r.left < -1.5) out.bad.push(`${name}: "${t}" is cut off at the side (${Math.round(r.left)} to ${Math.round(r.right)})`);
    if (e.tagName === 'BUTTON' && (r.height < 26 || r.width < 26)) out.bad.push(`${name}: button "${t}" is only ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (e.childElementCount === 0 && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !['INPUT', 'CANVAS', 'IMG'].includes(e.tagName) && getComputedStyle(e).display !== 'inline') out.bad.push(`${name}: "${t}" does not fit`);
    if (e.tagName === 'IMG' && e.complete && !e.naturalWidth) out.bad.push(`${name}: a picture is missing`);
  }
  const m = root.textContent.match(/undefined|NaN|\[object|Infinity|null/); if (m) out.bad.push(`${name}: says "${m[0]}"`);
}
const shut = async () => { for (let i = 0; i < 6 && q('.over'); i++) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await z(80); } for (let i = 0; i < 12 && (q('.story') || q('.say')); i++) { q('.story .skip')?.click(); q('.say')?.click(); await z(120); } };
/** Breaks a page on purpose. If this finds fewer than three things, the sweep itself is broken. */
export async function proof() {
  await shut(); window.game.openPhone('Family'); await z(200); const d = q('.device'), b = d.querySelector('.good b'), n = out.bad.length; b.style.cssText = 'display:block;white-space:nowrap;width:60px;overflow:hidden'; b.textContent = 'A very long line of undefined words'; d.querySelector('.good .btn').style.cssText = 'position:relative;left:900px'; look('proof', d); const got = out.bad.splice(n); out.seen--; await shut(); return got;
}
export async function screens() {
  const g = window.game, s = g.s, w = window.world; await shut(); g.quietly = true;
  for (const [n, set] of [['new', {}], ['rich', { money: 98765432, fans: 1234567, xp: 9000 }]]) {
    Object.assign(s, set); if (n === 'rich') { for (const x of [...R.SPOTS, ...R.RIDES, ...R.TRAYS, ...R.RECIPES, ...R.DISHES, ...R.PETS, ...R.CLOTHES, ...R.DECOR]) if (!s.own.includes(x.id)) s.own.push(x.id); s.stats.carts = 10; s.told.push(...Object.keys(STORY)); s.stats.rushes = 9; s.stats.golu = s.stats.caught = 1; s.round = 9; for (let i = 0; i < 40; i++) S.deliver(s); s.city = true; s.stage = 3; s.duel = 123456; s.manager = true; g.sync(); }
    look(`${n}: top of the screen`, q('#hud')); look(`${n}: goal`, q('#goal'));
    for (const p of ['Home', 'Messages', 'Business', 'Winners', 'Chaifeed', 'Tiffin', 'Photos', 'Map', 'Carts', 'Homes', 'Family', 'Dhanraj']) { g.openPhone(p); await z(p === 'Winners' ? 400 : 60); look(`${n}: phone ${p}`, q('.device')); if (p === 'Carts' && n === 'rich') { [...document.querySelectorAll('.good .btn')].find((b) => b.textContent === 'Hire')?.click(); await z(50); look('hiring', q('.device')); } if (p === 'Messages') for (let i = 0; i < document.querySelectorAll('.thread').length; i++) { document.querySelectorAll('.thread')[i].click(); await z(20); look(`${n}: chat ${i}`, q('.device')); q('.back').click(); await z(20); } await shut(); }
    for (const t of [['Rides'], ['Chai'], ['Menu'], ['Home'], ['Pets'], ['Clothes'], ['Food'], ['Snacks']]) { g.shop(t[0], 'Everything is fresh. Smell it.', 'clerk', t); await z(50); look(`${n}: shop ${t}`, q('.over .box')); await shut(); }
    g.openBag(); await z(50); look(`${n}: bag`, q('.over .box')); await shut(); g.openSettings(); await z(80); look(`${n}: settings`, q('.over .box')); await shut();
  }
  for (const id of Object.keys(STORY)) { void g.scene(id, true); await z(500); for (let k = 0; k < STORY[id].length && q('.story:not(.out)'); k++) { q('.story').click(); await z(30); look(`story ${id} ${k + 1}`, q('.story')); if (!q('.story .art svg')) out.bad.push(`story ${id} ${k + 1}: no picture`); q('.story').click(); await z(60); } await z(520); await shut(); }
  return out;
}
/** Every door in every place, and every room behind it. */
export async function places() {
  const g = window.game, w = window.world, res = {}; await shut(); g.quietly = true;
  for (const id of ['town', 'highway', 'city']) { await g.travel(id); await z(200); const from = [w.player.x, w.player.y], no = []; let ok = 0; const seen = new Set([from.join()]), todo = [from]; while (todo.length) { const [x, y] = todo.shift(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, y + b].join(); if (!seen.has(k) && w.free(x + a, y + b)) { seen.add(k); todo.push([x + a, y + b]); } } } for (const p of w.region.places) { if (seen.has(p.door.join())) ok++; else no.push(p.name); } res[id] = { doors: ok, cannotReach: no, squares: seen.size }; const away = [...w.actors.values()].filter((a) => a !== w.player && w.here(a) && ![[1, 0], [-1, 0], [0, 1], [0, -1], [0, 2]].some(([a1, b]) => seen.has([a.x + a1, a.y + b].join()))).map((a) => a.id); res[id].cannotTalk = away; }
  return res;
}
/** At the counter: what you cannot see while you cook, and while a customer pays. Call it once at each window size. */
export async function counter() {
  const g = window.game, w = window.world, T = g.tapri, run = (sec) => { for (let i = 0; i < sec * 30; i++) { g.update(1 / 30); w.update(1 / 30); } }; g.quietly = true;
  if (!T.shift) { for (let i = 0; i < 4; i++) { await shut(); await z(250); } await g.cut(() => w.enter(0, [12, 18], 'up')); g.s.stats.rushes = 9; g.s.xp = 200; void g.work(); for (let i = 0; i < 60 && !T.shift; i++) await z(100); await z(1500); }
  const s = T.shift, off = (want) => [...new Set(T.targets().filter(([h]) => want(h)).map(([h, p]) => [h.k + (h.cash?.v ?? ''), T.project(p)]).filter(([, p]) => Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98).map(([k, p]) => `${k} ${p.x.toFixed(2)},${p.y.toFixed(2)}`))];
  s.left = 90; g.s.food = 100; s.goat = 0; for (let i = 0; i < 200 && !s.front; i++) run(0.1); const c = s.front, was = c.stage; c.stage = 'order'; c.gave = []; T.settleCash(); run(1.5); const cook = off((h) => h.k !== 'cash' && h.k !== 'jar'); void was;
  c.want = []; c.eat = []; c.bill = 36; s.bill(c); c.gave = [{ id: 9999, v: 50 }]; c.due = 14; T.settleCash(); run(1.5); return { size: `${innerWidth}x${innerHeight}`, cook, pay: off((h) => h.k === 'cash'), stage: c.stage };
}
