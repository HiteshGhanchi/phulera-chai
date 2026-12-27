/** Plays the real game in the browser, with real taps, drags and buttons, on a fast clock. For testing only.
 *  In the console of `npm run dev`: `const a = await import('/tests/autoplay.js'); a.play({ pace: 1.4 })`, then look at `autoplay`. */
import * as L from '../src/game/life.ts';
import * as R from '../src/game/rules.ts';
import { FULL, make } from '../src/game/shift.ts';
import { HERO } from '../src/game/rules.ts';

const FPS = 30, out = { log: [], errors: [], sit: 0, story: 0, counter: 0, walk: 0, panel: 0, turns: [], done: false, note: '' };
const real = { set: window.setTimeout.bind(window), now: performance.now.bind(performance) }, pipe = new MessageChannel(); let wake = null; pipe.port1.onmessage = () => wake?.();
const breathe = () => new Promise((r) => { wake = r; pipe.port2.postMessage(0); });
let vt = 0, timers = [], ids = 1e6, draw = null;
/** Takes over the clock, so an hour of play passes in a minute. */
function takeClock() {
  vt = real.now(); const base = Date.now() - vt; performance.now = () => vt; Date.now = () => Math.floor(base + vt);
  window.setTimeout = (f, ms = 0) => { timers.push({ id: ++ids, at: vt + ms, f }); return ids; }; window.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
  window.requestAnimationFrame = () => 0; draw = world.pipe.render.bind(world.pipe); world.pipe.render = () => {};
}
const g = () => window.game, s = () => g().s, q = (sel) => document.querySelector(sel);
let part = 'walk', steps = 0;
async function step() {
  vt += 1000 / FPS; out.sit += 1 / FPS; out[part] += 1 / FPS; const due = timers.filter((t) => t.at <= vt); if (due.length) { timers = timers.filter((t) => t.at > vt); due.forEach((t) => t.f()); }
  g().update(1 / FPS); world.update(1 / FPS); if (++steps % 3 === 0 || due.length) await breathe(); if (steps % 900 === 0) { draw(); await new Promise((r) => real.set(r, 0)); }
}
const pass = async (sec) => { for (let i = Math.max(1, Math.round(sec * FPS)); i > 0; i--) await step(); };
const until = async (f, max, what) => { for (let i = 0; i < max * FPS; i++) { if (f()) return true; await step(); } out.errors.push(`${what} did not happen in ${max}s (${note()})`); return false; };
const note = () => `${Math.round(s().played / 60)}m ${world.region.id}/${world.room} at ${world.player.x},${world.player.y} busy ${g().busy}`;
const mark = (t) => out.log.push(`${Math.round(s().played / 60)}m ${t}`);
let pace = 1, slip = 0, stroll = 1;

/* ---------- reading ---------- */
/** People read about 200 words a minute, and then find the button. */
const read = (t) => t.split(/\s+/).length / 3.3 + 0.7;
async function listen() {
  for (let k = 0; k < 60; k++) {
    const story = q('.story:not(.out)'), say = q('#talk .say'), box = story ?? say; if (!box) { if (q('.story')) { await step(); continue; } return; } const was = part; part = 'story';
    if (box.querySelector('.more')?.hidden) await until(() => !box.isConnected || !box.querySelector('.more').hidden, 30, 'the end of a line'); const text = box.querySelector('.words')?.textContent ?? ''; await pass(Math.max(0.5, read(text) - text.length * 0.03)); (story ?? say).click(); await pass(0.1); part = was;
  }
}
/** Waits until you can walk again. */
async function free() { for (let k = 0; k < 400; k++) { await listen(); if (!g().busy && !q('.over') && !g().tapri.shift) { await pass(0.1); if (!g().busy) return; } if (q('.died')) { out.errors.push(`died (${note()})`); return; } await pass(0.1); } out.errors.push(`never free (${note()})`); }

/* ---------- walking and buying ---------- */
async function walkTo(to, what, end) { await free(); const was = part; part = 'walk'; for (let k = 0; k < 8; k++) { await listen(); if (end()) break; if (!g().busy && !g().route.length && !world.player.moving) g().walk(to); await until(() => end() || g().busy || (!g().route.length && !world.player.moving), 60 * stroll, `walking to ${what}`); await pass(0.15); } if (!end()) out.errors.push(`could not reach ${what} (${note()})`); part = was; await pass(1 * stroll); }
const at = (x, y) => () => world.player.x === x && world.player.y === y && !world.player.moving;
async function outside() { if (world.room) { const w = world, rows = [...Array(14).keys()].flatMap((y) => [...Array(20).keys()].map((x) => [x, y])).filter(([x, y]) => w.tileAt(x, y) === 'E'), to = rows[0]; await walkTo(to, 'the door out', () => !world.room); await free(); } if (world.region.id !== 'town') { g().openPhone('Map'); await pass(1.5); await press('.good .btn', 'Go', 'Your tapri'); await free(); } }
/** Presses a button that a person could press. */
async function press(sel, label, near) {
  const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim().startsWith(label) && !x.disabled && (!near || x.closest('.good, li')?.textContent.includes(near))); if (!b) { out.errors.push(`no button ${label} ${near ?? ''} (${note()})`); return false; }
  const r = b.getBoundingClientRect(); if (r.width < 20 || r.height < 20) out.errors.push(`button ${label} is tiny`); if (r.right > innerWidth + 1 || r.left < -1) out.errors.push(`button ${label} is off the screen`); b.click(); await pass(0.3); return true;
}
async function closeAll() { while (q('.over')) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await pass(0.3); } await free(); }
async function shopping(door, list) {
  await outside(); const d = world.region.places.find((p) => p.id === door).door; await walkTo(d, `shop ${door}`, () => !!q('.over')); part = 'panel'; await pass(3 * pace);
  for (const [tab, name] of list) { if (q('.tabs button')) await press('.tabs button', tab); await pass(1.2 * pace); await press('.good .btn', '₹', name); mark(name); await pass(0.8 * pace); } part = 'walk'; await closeAll();
}
async function phone(page, work) { await free(); part = 'panel'; g().openPhone(page); await pass(2.2 * pace); const kept = await work(); part = 'walk'; await pass(0.3); if (!kept) await closeAll(); else await free(); }
async function home() {
  await outside(); const h = R.houseOf(s()); if (h.region !== 'town') { void g().goHome(); await pass(1); } else await walkTo(world.region.places.find((p) => p.id === h.room).door, 'home', () => world.room === h.room); await free(); const way = g().beside('amma'); if (!way) { out.errors.push('cannot reach Amma'); return; } if (way.length) { const to = way.at(-1); await walkTo(to, 'Amma', at(...to)); } void g().meet('amma'); await pass(0.2); await listen(); await until(() => q('.over'), 5, 'the family page'); part = 'panel'; await pass(2 * pace);
  if (s().ration < 3 && s().money > 160) await press('.good .btn', '₹', 'Fill the kitchen'); if (s().food < 70 && s().ration > 0) await press('.good .btn', 'Eat', 'Dinner together'); part = 'walk'; await pass(0.3); if (q('.over')) await closeAll(); else await free();
}

/* ---------- the counter ---------- */
function point(kind, p) { const c = q('#game'), r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent({ down: 'pointerdown', move: 'pointermove', up: 'pointerup' }[kind], { clientX: r.left + ((p.x + 1) / 2) * r.width, clientY: r.top + ((1 - p.y) / 2) * r.height, pointerId: 1, bubbles: true })); }
const T = () => g().tapri, spot = (f) => { const t = T().targets().find(([h]) => f(h)); return t && T().project(t[1]); };
const seen = new Set(), same = (a, b) => a.k === b.k && a.cup === b.cup && (a.cash?.v === b.cash?.v) && a.id === b.id;
async function touch(f, sec) {
  const t = T().targets().find(([h]) => f(h)); if (!t) return false; const p = T().project(t[1]); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) await pass(0.6); const p2 = T().project(t[1]); p.copy(p2); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) { const k = `${t[0].k}${t[0].id ?? t[0].cash?.v ?? ''} is off the screen`; if (!seen.has(k)) { seen.add(k); out.errors.push(k); } }
  T().ptr.set(p.x, p.y); const hit = T().find(); if (!hit || !same(hit, t[0])) { const k = `a tap on ${t[0].k}${t[0].cash?.v ?? t[0].id ?? ''} hits ${hit?.k ?? 'nothing'}${hit?.cash?.v ?? hit?.id ?? ''}`; if (!seen.has(k)) { seen.add(k); out.errors.push(k); } }
  point('down', p); await pass(0.09); point('up', p); await pass(Math.max(0.05, sec * pace - 0.09)); return true;
}
async function drag(from, to, sec, hold) { const a = spot(from); if (!a) return; point('down', a); await pass(0.12); for (let i = 1; i <= 6; i++) { const b = spot(to); if (!b) break; point('move', { x: a.x + ((b.x - a.x) * i) / 6, y: a.y + ((b.y - a.y) * i) / 6 }); await pass((0.3 * pace) / 6); } const b = spot(to); if (b) point('move', b); if (hold) await until(hold, 6, 'pouring'); point('up', b ?? a); await pass(sec * pace); }
async function counter() {
  await outside(); const [bx, by] = R.BASES.town.at; if (!(Math.abs(world.player.x - bx - 0.5) < 2 && Math.abs(world.player.y - by) < 1.6)) await walkTo([bx, by + 1], 'the tapri', () => Math.abs(world.player.x - bx - 0.5) < 2 && Math.abs(world.player.y - by) < 1.6); await free(); g().act(); await turn();
}
async function turn() {
  if (!(await until(() => T().shift, 8, 'the counter'))) return; const sh = T().shift; part = 'counter'; await until(() => !g().busy, 5, 'the counter opening'); let who = 0;
  for (let k = 0; k < 4000 && !sh.over && T().shift === sh; k++) {
    const p = sh.pot, f = sh.front, start = vt;
    if (sh.goat > 0 && Math.random() > slip) { await touch((h) => h.k === 'goat', 0.5); continue; }
    if (!p.cups) { if (p.boiled) { await touch((h) => h.k === 'stove', 0.4); continue; } const next = !p.water ? 'water' : !p.leaf ? 'leaves' : !p.milk ? 'milk' : ''; if (next) { await touch((h) => h.k === next, 0.35); await pass(0.75); continue; } if (!f || f.stage === 'order') { const c = f && sh.tray.length < sh.size && sh.tray.length < f.want.length; if (c) await touch((h) => h.k === 'stack', 0.4); else await pass(0.15); if (!f?.eat.length) continue; } }
    if (!f) { await pass(0.15); continue; } if (f.id !== who) { who = f.id; await pass(0.8 * pace); continue; }
    if (f.stage === 'order') {
      if (f.eat.length) { await touch((h) => h.k === 'dish' && h.id === f.eat[0], 0.45); await pass(0.1); continue; } const w = f.want, good = sh.tray.find((c) => c.level >= FULL && w.includes(c.sugar)), low = sh.tray.find((c) => c.level < FULL), dry = sh.tray.find((c) => c.level >= FULL && c.sugar < Math.max(...w));
      if (good) await drag((h) => h.k === 'cup' && h.cup === good, (h) => h.k === 'guest', 0.35); else if (dry) await drag((h) => h.k === 'sugar', (h) => h.k === 'cup' && h.cup === dry, 0.3);
      else if (low) { if (!p.cups) { await pass(0.1); continue; } const aim = Math.random() < slip ? 0.98 : 0.72; await drag((h) => h.k === 'pot', (h) => h.k === 'cup' && h.cup === low, 0.3, () => low.level >= aim || !sh.pot.cups || sh.over); }
      else if (sh.tray.length < sh.size) await touch((h) => h.k === 'stack', 0.35); else { const bad = sh.tray[0]; await drag((h) => h.k === 'cup' && h.cup === bad, (h) => h.k === 'bucket', 0.4); }
    } else if (f.gave.length) { await pass(0.35); const c = f.gave[0]; await touch((h) => h.k === 'cash' && h.where === 'paid' && h.cash === c, 0.5); }
    else { const have = sh.hand.reduce((a, c) => a + c.v, 0), way = make(sh.box, f.due - have); await pass(0.6 * pace); if (way) for (const c of way) { await touch((h) => h.k === 'cash' && h.where === 'box' && h.cash.v === c.v, 0.6); } const b = q('.order .btn'); if (b && !b.disabled) { b.click(); await pass(0.4 * pace); } else await pass(0.3); }
    if (vt === start) await pass(0.1);
  }
  await until(() => q('.over .big'), 8, 'the result'); out.turns.push([Math.round(s().played / 60), sh.served, sh.cups, sh.earned, sh.missed]); if (sh.served < 2 && s().stats.rushes > 1) out.errors.push(`only ${sh.served} served (${note()})`); await pass(3.5 * pace); part = 'walk';
}

/* ---------- a whole life ---------- */
const plan = () => { const x = s(), can = (t, n) => R.list(t).filter((y) => !x.own.includes(y.id) && y.price > 0 && !R.canBuy(x, y)).slice(0, n); return { can }; };
async function between() {
  const x = s(), spare = () => Object.values(x.workers).reduce((a, w) => a + w.wage, 0) + 80, goal = () => R.goalOf(x)?.stat;
  if (x.stage === 3 && x.money >= L.cafePrice(x)) { await phone('Business', async () => { mark('WON'); await press('.steps .btn', '₹', 'Buy Dhanraj'); return true; }); return; }
  if (R.nextStage(x) && !R.whyNot(x)) { const n = R.nextStage(x).name; await phone('Business', async () => { mark(n.toUpperCase()); await press('.steps .btn', '₹', n); return true; }); }
  const saving = x.stage === 3 ? 20000 : Infinity;
  for (const c of R.SPOTS) { if (x.own.includes(c.id) && !x.workers[c.id] && x.money > 200) await phone('Carts', async () => { if (!q('.hand')) await press('.good .btn', 'Hire', c.name); await pass(1.5 * pace); const b = document.querySelectorAll('.hand .btn')[1]; if (b && !b.disabled) { b.click(); await pass(0.3); } }); if (!x.own.includes(c.id) && c.region === 'town' && c.price < saving && x.money > c.price * 1.4 + spare() && (goal() !== 'stage' || x.stats.carts < (R.nextStage(x)?.carts ?? 9))) { await phone('Carts', async () => { mark(c.name); await press('.good .btn', '₹', c.name); await pass(1.5 * pace); const b = document.querySelectorAll('.hand .btn')[1]; if (b && !b.disabled) { b.click(); await pass(0.3); } }); break; } }
  const buy = ['Chai', 'Menu'].flatMap((t) => plan().can(t, 3).filter((y) => y.price < saving && x.money > y.price * 1.15 + spare()).map((y) => [t, y.name, y.price])).sort((a, b) => a[2] - b[2]); let left = x.money - spare(); const list = []; for (const y of buy) if ((left -= y[2]) > 0) list.push(y);
  if (goal() === 'home' && x.money > 500) list.push(['Home', 'Money plant']); if (list.length) await shopping(5, list);
  if (goal() === 'pets' && x.money > 1200) await shopping(4, [['Pets', 'Hen']]);
  if (goal() === 'rides' && x.money >= 200) { await outside(); g().guided = true; g().guide(); await until(() => q('#talk .say') || g().busy, 60, 'Baba'); await listen(); await until(() => q('.over'), 5, 'Baba’s shop'); await press('.good .btn', '₹', 'Running shoes'); mark('shoes'); await closeAll(); }
  if (goal() === 'caught') { await outside(); const was = x.stats.caught, t0 = vt; while (x.stats.caught === was && vt - t0 < 90000) { if (!g().busy && !g().route.length && !g().talkTo) { g().guided = true; g().guide(); } await listen(); await pass(0.4); } mark(`Tikona in ${Math.round((vt - t0) / 1000)}s`); if (x.stats.caught === was) out.errors.push('never caught Tikona'); await free(); }
  if (goal() === 'house' && L.nextHouse(x) && x.money > L.nextHouse(x).price * 1.3) await phone('Homes', async () => { mark('house'); await press('.good .btn', '₹', L.nextHouse(x).name); return true; });
  if (goal() === 'city' && R.levelOf(x.xp).level >= R.CITY.level && x.money > R.CITY.price * 1.3) { await phone('Map', async () => { mark('city tapri'); await press('.good .btn', '₹', 'Rent a tapri'); return true; }); await free(); await outside(); }
  if (Object.values(x.tills).some((n) => n > 300) && !x.manager && x.stats.carts) for (const c of R.SPOTS) if (x.own.includes(c.id) && c.region === 'town' && (x.tills[c.id] ?? 0) > 60) { await outside(); const to = [[0, 1], [1, 1], [-1, 0], [2, 0], [0, -1], [0, 2]].map(([a, b]) => [c.at[0] + a, c.at[1] + b]).find(([a, b]) => world.free(a, b) && world.tileAt(a, b) !== 'D'); if (to) await walkTo(to, c.name, () => (x.tills[c.id] ?? 0) < 20); }
  if (x.food < 55 || x.ration < 1 || goal() === 'dined' || (goal() === 'ate' && x.food < 97)) await home(); if (x.health < 40) { L.treat(x); out.errors.push('needed the doctor'); }
}
export async function play(o = {}) {
  ({ pace = 1, slip = 0.05, stroll = 1 } = o); window.autoplay = out; const t0 = real.now(); takeClock(); addEventListener('error', (e) => out.errors.push(`error: ${e.message}`)); addEventListener('unhandledrejection', (e) => out.errors.push(`rejected: ${e.reason?.message ?? e.reason}`));
  try {
    if (q('.naming')) { q('.naming input').value = 'Test'; q('.naming').requestSubmit(); await pass(3 * pace); }
    await free(); mark(`start as ${HERO}`);
    for (let i = 0; i < 140 && !s().docup && !out.stop; i++) { await counter(); const more = o.again && i % 2 && s().food > 45; await press('.over .btn', more ? 'One more turn' : 'Walk around'); if (more) { await pass(0.4); await turn(); await press('.over .btn', 'Walk around'); } await pass(0.4); await free(); out.note = `${note()} ₹${s().money}`; await between(); await pass(6 * (stroll - 1) + 1); }
    if (s().docup) { for (let k = 0; k < 300 && !q('.sharebox'); k++) { await listen(); await pass(0.2); } out.won = s().won; }
  } catch (e) { out.errors.push(`stopped: ${e.stack}`); }
  out.real = Math.round((real.now() - t0) / 1000); out.done = true; draw(); return out;
}
/** Draws one frame, for a picture. */ export const show = () => { draw(); };
