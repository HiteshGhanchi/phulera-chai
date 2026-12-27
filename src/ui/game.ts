import { CAST, CHAT, CROWD, POSTS, GUESTS } from '../game/cast';
import { time } from '../game/board';
import { keepUp } from './online';
import * as L from '../game/life';
import * as R from '../game/rules';
import * as S from '../game/social';
import type { SceneId } from '../game/story';
import { Shift, times, type Event } from '../game/shift';
import { Animal, animalUrl } from '../gfx/animals';
import { foodUrl } from '../gfx/food';
import { portrait } from '../gfx/sprites';
import { STEP, type Dir } from '../world/actor';
import { path, type Pt } from '../world/map';
import { streetCart } from '../world/models';
import { ready, REGIONS } from '../world/regions';
import { exitOf, ROOMS } from '../world/rooms';
import { place, PLOT } from '../world/shop';
import { Tapri } from '../world/tapri';
import { vehicle, type VehicleId } from '../world/vehicles';
import type { World } from '../world/world';
import * as THREE from 'three';
import { h, moveFocus, rupees, wait } from './dom';
import { openLook, prefs } from './look';
import { phone, type Page } from './phone';
import { nameBox, winBox } from './share';
import { loop, mood, sfx, wake } from './sound';

const SAVE = 'sitarapur-chai-save-2';
type Stray = 'tikona' | 'golu'; const STRAYS: Stray[] = ['tikona', 'golu'], CHEERS = ['Perfect!', 'Crazy!', 'Ekdum mast!', 'Full paisa vasool!', 'Jhakaas!', 'Wah, wah!'];
const BARE = new Map(R.HOUSES.map((x) => [x.room, { ...ROOMS[x.room] }]));
/** Goals you do on the phone, and on which page. */
const ON_PHONE: Partial<Record<R.Stat, Page>> = { stage: 'Business', carts: 'Carts', hired: 'Carts', city: 'Map', house: 'Homes', trip: 'Family', duels: 'Dhanraj', docup: 'Business' };
/** What each door in town sells. Other doors open into rooms. */
const SHOPS: Record<number, { who: string; hi: string; tabs: R.Tab[] }> = {
  3: { who: 'clerk', hi: 'Everything is fresh. Smell it.', tabs: ['Food', 'Snacks'] }, 4: { who: 'cyber', hi: 'They all want to go home with you.', tabs: ['Pets'] },
  5: { who: 'shop', hi: 'Things for your tapri, and for your home.', tabs: ['Chai', 'Menu', 'Home'] }, 10: { who: 'rocky', hi: 'You need a look. I have looks.', tabs: ['Clothes'] },
};
const NAMES = ['Asha', 'Imran', 'Meena', 'Raju', 'Farida', 'Gopal', 'Tara', 'Salim', 'Jyoti', 'Vikram', 'Lata', 'Anwar', 'Sunita', 'Bittu', 'Noor', 'Kamal'];

export function load(): R.State { const fresh = R.newState(); try { const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as R.State | null; return s && Array.isArray(s.own) && Array.isArray(s.told) ? { ...fresh, ...s, ...(s.played === undefined ? older(s) : {}), stats: { ...fresh.stats, ...s.stats, ...(s.played === undefined && s.docup ? { stage: 3 } : {}) } } : fresh; } catch { return fresh; } }

/** Saves from before the clock: guess the time played, and count a café already won as a finished game. */
const older = (s: R.State): Partial<R.State> => { const played = Math.max(1, (s.stats?.rushes ?? 0) * 200); return { played, paid: played, ...(s.docup ? { stage: 3, won: played } : {}) }; };

export class Game {
  private el = { hud: h('div', { id: 'hud' }), goal: h('div', { id: 'goal' }), toasts: h('div', { id: 'toasts', 'aria-live': 'polite' }), talk: h('div', { id: 'talk' }), fade: h('div', { id: 'fade', class: 'on' }), pad: h('div', { id: 'pad' }), near: h('button', { id: 'near', class: 'btn gold', hidden: true, onclick: () => this.act() }), work: h('div', { id: 'work', hidden: true }) };
  private when = h('div', { class: 'chip clock', title: 'How long you have played. Beat Dhanraj as fast as you can' }); private cash = h('div', { class: 'chip money' }); private level = h('div', { class: 'chip level' }); private bars = [h('i', null), h('i', null)]; private lifeBox = h('div', { class: 'life', 'aria-label': 'Your health and food' }, h('span', { class: 'icons hearts' }, this.bars[0]), h('span', { class: 'icons meals' }, this.bars[1])); private talkBtn = h('button', { class: 'talkbtn', tabIndex: -1, onclick: () => this.act() }, 'TALK');
  private phoneBtn = h('button', { class: 'btn small ring', onclick: () => this.openPhone() }, 'Phone');
  private busy = 0; private held: Dir[] = []; private route: Pt[] = []; private talkTo: string | null = null; private thenDo: (() => void) | null = null; private guided = false; private seller = false;
  private tapri: Tapri; private carts = new Map<string, THREE.Group>(); private ride: THREE.Group | null = null; private pet: { a: Animal; id: string } | null = null; private trail: THREE.Vector3[] = [];
  private tick = 0; private quietly = false;

  constructor(private world: World, private app: HTMLElement, private stage: HTMLElement, private s: R.State) {
    const { hud, goal, toasts, talk, fade, pad, near, work } = this.el;
    hud.append(this.when, this.cash, this.lifeBox, this.level, h('div', { class: 'grow' }), h('button', { class: 'btn small', onclick: () => this.openBag() }, 'Bag'), this.phoneBtn, h('button', { class: 'btn small', onclick: () => this.openSettings() }, 'Settings'));
    stage.append(hud, goal, near, work, toasts, talk, fade); app.append(pad); app.classList.add('play');
    this.tapri = new Tapri(world, [...CROWD, ...['girl', 'farmer', 'woman1', 'man1', 'masterji', 'boy'].map((k) => CAST[k].look), ...GUESTS.map((x) => x.look)], this.report());
    this.controls(); world.onStep = () => this.stepped(); void this.begin();
  }

  /* ---------- starting: straight into the game, at home ---------- */

  private async begin() {
    const w = this.world, s = this.s, away = s.seen ? (Date.now() - s.seen) / 60000 : 0, H = R.houseOf(s); R.sell(s, away); this.furnish(false); this.dress(); this.people(); if (H.region !== 'town') { await ready(); w.travel(H.region); }
    w.setWeather({ wet: 0.1, haze: 0.25, festive: false, bridge: true, rain: 0, dust: 0, fireworks: false }); this.light(true); w.enter(H.room, [4, 4], 'down'); w.view = 'walk'; w.cut(); this.sync(); void this.setCarts(); if (!s.told.includes('start')) { await wait(50); /* the loading screen goes first */ if (!s.nick) await new Promise<void>((done) => this.panel((close) => nameBox(s, close), done)); await this.scene('start'); }
    await wait(150); this.el.fade.classList.remove('on'); const full = R.SPOTS.reduce((a, p) => a + Math.floor(s.tills[p.id] ?? 0), 0);
    if (s.docup && !s.told.includes('end')) { void this.won(); return; }
    if (!s.stats.rushes) { await this.say('amma', 'There is one dinner left. Talk to me when you are hungry. The tapri is out of the door and up the road.'); if (matchMedia('(pointer: coarse)').matches) this.toast('Tap where you want to walk'); else this.toast('Arrow keys, or click where you want to walk'); }
    else if (away > 5 && full) this.toast(`Your carts made ${rupees(full)} while you were away`, 'up');
  }
  private get home() { return R.houseOf(this.s).room; }
  /** The light in the street changes a little after every turn. */
  private light(now = false) { this.world.setHour([9.5, 11, 15.5, 17][this.s.stats.rushes % 4], now); }
  /** His company is yours. The last scene, then your time goes on the board. */
  private async won() { await this.scene('end'); await this.setCarts(); sfx('win'); this.panel((close) => winBox(this.s, (t) => this.toast(t, 'up'), () => this.save(), close)); }
  /** You built the next step. Everybody comes to see it, and so does he. */
  private async grown() {
    const s = this.s, w = this.world, id = (['shop', 'bigcafe', 'company'] as const)[s.stage - 1], line = ['Nice bricks. Did you steal them?', 'Two floors. The higher you go, the longer the fall.', 'Enjoy it. I am NOT worried. Do I look worried?'][s.stage - 1]; await this.scene(id);
    await this.cut(async () => { if (w.region.id !== 'town') w.travel('town', [14, 19], 'up'); else w.enter(0, [14, 19], 'up'); this.light(true); await this.setCarts(); w.addActor('dhanraj', CAST.dhanraj.look, 0, 15, 18, 'down').region = 'town'; }); await wait(900); await this.say('dhanraj', line); this.toast(`${R.stageOf(s).name}: people now pay ${Math.round(R.stageOf(s).pay * 100)}% more`, 'up'); this.sync(); void this.prizes();
  }
  /** New messages on your phone, one at a time. */
  private mail(list = S.deliver(this.s)) { for (const m of list) { sfx('buzz'); this.toast(`${CAST[m.who].name}: ${m.text.length > 46 ? `${m.text.slice(0, 44)}…` : m.text}`); } if (list.length) this.sync(); }
  /** A story scene. Each one is shown once in a life. */
  private async scene(id: SceneId, again = false) { if (this.s.told.includes(id) && !again) return; this.telling = true; await this.hold(async () => { const { playScene } = await import('./story'); this.el.hud.hidden = true; await playScene(this.stage, this.s, id); this.el.hud.hidden = false; if (!this.s.told.includes(id)) this.s.told.push(id); this.save(); }); this.telling = false; }
  /** Your clock stops while a story is being told. */ private telling = false; private at = performance.now();
  /** Dhanraj turns up when the time is right. */
  private async beats() { const t = this.s.stats; if (this.busy || this.tapri.shift) return; if (t.rushes >= 1) await this.scene('taunt'); if (t.rushes >= 3 && !this.s.told.includes('crazy')) { await this.scene('crazy'); const n = S.crazy(this.s); if (this.world.region.id === 'town') this.people(); sfx('win'); this.toast(`Pappu buys 20 cups: +${rupees(n)}, and 250 new followers`, 'up'); this.sync(); void this.prizes(); }
    if (this.s.stage && !this.s.told.includes('swag') && t.rushes >= 5) { await this.scene('swag'); this.toast('You learned the high pour. Tips are up by 15%, for good', 'up'); } if (t.carts >= 3 && !this.s.docup) await this.scene('war'); if (this.s.stage === 3 && !this.s.docup) { const c = L.close(this.s); if (c > 0.68) await this.scene('close1'); if (c > 0.74 && !this.s.told.includes('roast')) { await this.scene('roast'); this.toast(`Dhanraj’s company now costs ${rupees(L.cafePrice(this.s))}`, 'up'); this.sync(); } if (c > 0.82) await this.scene('close2'); if (c > 0.92) await this.scene('close3'); } }
  private save() { this.s.seen = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(this.s)); } catch { /* private window: play on without saving */ } }
  /** Puts what you bought into the rooms and on the walls. */
  private furnish(now = true) {
    const id = this.home, bare = BARE.get(id)!; for (const [k, v] of BARE) Object.assign(ROOMS[k], v); const rows = bare.rows.map((r) => [...r]); let paint: [string, string] = [bare.paint, bare.band]; for (const d of R.DECOR) if (this.s.own.includes(d.id)) { for (const [c, x, y] of d.put) rows[y][x] = c; if (d.paint) paint = d.paint; }
    ROOMS[id].rows = rows.map((r) => r.join('')); [ROOMS[id].paint, ROOMS[id].band] = paint; if (this.s.own.includes('paint')) ROOMS[id].wear = 0.02; if (now) this.world.redo(id);
  }
  private dress() {
    const s = this.s, w = this.world; w.setLook(R.lookOf(s)); if (this.ride) w.scene.remove(this.ride); const r = R.RIDES.find((x) => x.id === s.ride)!; this.ride = r.model ? vehicle(r.model as VehicleId, r.color) : null; if (this.ride) w.scene.add(this.ride);
    if (this.pet?.id !== s.pet) { if (this.pet) w.scene.remove(this.pet.a.group); this.pet = s.pet ? { id: s.pet, a: new Animal(s.pet, 0, () => 0, 0, 0) } : null; if (this.pet) w.scene.add(this.pet.a.group); this.trail = []; }
  }
  private people() { const w = this.world; this.outing = false; for (const [id, [r, x, y, d]] of Object.entries(POSTS)) { if (id === 'pappu' && !this.s.told.includes('crazy')) continue; const a = w.addActor(id, CAST[id].look, r === 6 ? this.home : r, x, y, d); a.region = 'town'; } }
  private outing = false; private front: THREE.Group | null = null;
  /** Your tapri and the carts you own, in the place you are now. Carts for sale stand there empty. */
  private async setCarts() {
    const w = this.world, id = w.region.id, base = id === 'town' || id === 'city' ? R.BASES[id] : null; for (const g of this.carts.values()) g.removeFromParent(); this.carts.clear(); w.blocked.clear(); for (const k of [...w.actors.keys()]) if (k.startsWith('w-')) w.removeActor(k); w.removeActor('dhanraj'); this.front?.removeFromParent(); this.front = null; if (id === 'town' && this.s.stage) { this.front = place(this.s.stage); this.front.position.y = w.region.foot(15.5, 17); w.region.group.add(this.front); for (const [x, y] of PLOT) w.blocked.add(`town:${x},${y}`); } this.tapri.group.removeFromParent();
    if (base) { const [x, y] = base.at; this.tapri.group.position.set(x + 1, w.region.foot(x + 1, y + 0.5), y + 0.5); w.region.group.add(this.tapri.group); for (const dx of [0, 1]) w.blocked.add(`${id}:${x + dx},${y}`); if (this.s.duel && (id === 'town' || this.s.city)) w.addActor('dhanraj', CAST.dhanraj.look, 0, x + 2, y, 'down').region = id; }
    for (const p of R.SPOTS) if (p.region === id && this.s.own.includes(p.id)) { for (const dx of [0, 1]) w.blocked.add(`${id}:${p.at[0] + dx},${p.at[1]}`); const g = await streetCart(); if (w.region.id !== id) return; g.position.set(p.at[0] + 1, w.region.foot(p.at[0] + 1, p.at[1] + 0.5), p.at[1] + 0.5); this.carts.set(p.id, g); w.region.group.add(g); const who = this.s.workers[p.id], k = `w-${p.id}`, at = ([[-1, 0], [2, 0], [0, -1], [1, -1]] as Pt[]).map(([dx, dy]): Pt => [p.at[0] + dx, p.at[1] + dy]).find((q) => w.region.walkable(q[0], q[1], true) && !'D'.includes(w.region.tile(...q))); if (who && at) { CAST[k] = { name: who.name, look: CROWD[who.face] }; w.addActor(k, CROWD[who.face], 0, at[0], at[1], 'down').region = id; } }
  }

  /* ---------- the top of the screen ---------- */

  private sync(save = true) {
    const s = this.s, l = R.levelOf(s.xp); this.when.textContent = time(s.won || s.played); this.when.classList.toggle('won', !!s.won); this.bars.forEach((b, i) => (b.style.width = `${Math.ceil([s.health, s.food][i] / 5) * 5}%`)); this.lifeBox.setAttribute('aria-label', `Health ${Math.round(s.health)}, food ${Math.round(s.food)}, out of 100`); this.lifeBox.classList.toggle('low', s.health < 30 || s.food < 15); const m = rupees(s.money); if (this.cash.textContent !== m) { this.cash.textContent = m; this.cash.classList.remove('bump'); void this.cash.offsetWidth; this.cash.classList.add('bump'); }
    const n = S.unread(s); this.phoneBtn.replaceChildren('Phone', ...(n ? [h('em', null, String(n))] : [])); this.level.replaceChildren(`Level ${l.level}`, h('i', { style: `width:${(l.into / l.of) * 100}%` })); this.showGoal(); if (save) this.save();
  }
  private toast(text: string, kind = '') { const t = h('div', { class: `toast ${kind}` }, text); this.el.toasts.append(t); while (this.el.toasts.children.length > 4) this.el.toasts.firstChild!.remove(); setTimeout(() => t.remove(), 3400); }
  private showGoal() {
    const g = R.goalOf(this.s), el = this.el.goal; el.hidden = !g || this.busy > 0 || !!this.tapri.shift; if (!g) return; const now = Math.min(this.s.stats[g.stat], g.n);
    el.replaceChildren(h('span', null, g.text, h('small', null, `${g.n > 1 ? `${now.toLocaleString('en-IN')} of ${g.n.toLocaleString('en-IN')}. ` : ''}Prize ${rupees(g.prize)}`), this.s.docup ? null : h('span', { class: 'near', title: 'How close you are to beating Dhanraj' }, h('i', { style: `width:${L.close(this.s) * 100}%` }), h('small', null, `Beat Dhanraj: ${Math.floor(L.close(this.s) * 100)}%`))), h('button', { class: 'btn small gold', onclick: () => { (document.activeElement as HTMLElement).blur(); this.guided = true; this.guide(); } }, ON_PHONE[g.stat] ? 'Show me' : 'Walk there'));
  }
  private async prizes() { for (let g = R.claim(this.s); g; g = R.claim(this.s)) { sfx('win'); this.toast(`Done: ${g.text}. +${rupees(g.prize)}`, 'up'); this.sync(); await wait(500); } }

  /* ---------- talking, panels ---------- */

  private async hold<T>(work: () => Promise<T>) { this.busy++; this.route = []; this.thenDo = null; this.el.goal.hidden = true; this.el.near.hidden = true; try { return await work(); } finally { this.busy--; this.showGoal(); } }
  private tap(node: HTMLElement, ready: () => boolean) {
    return new Promise<void>((done) => { const go = (e: globalThis.Event) => { if (e instanceof KeyboardEvent && (!['Enter', ' ', 'z', 'Z'].includes(e.key) || e.repeat)) return; e.preventDefault(); e.stopPropagation(); if (!ready()) return; removeEventListener('keydown', go, true); node.removeEventListener('click', go); done(); }; addEventListener('keydown', go, true); node.addEventListener('click', go); });
  }
  private say(who: string, text: string) {
    return this.hold(async () => {
      const a = this.world.actors.get(who), p = this.world.player; if (a && a.room === this.world.room) { a.face([p.x, p.y]); p.face([a.x, a.y]); }
      const words = h('div', { class: 'words' }), more = h('span', { class: 'more' }, '▼'), n = h('div', { class: 'box say', role: 'status' }, h('img', { class: 'face', src: portrait(CAST[who].look, 'happy'), alt: '' }), h('div', null, h('div', { class: 'who' }, CAST[who].name), words), more); let full = prefs.instant, i = 0; more.hidden = true; this.el.talk.replaceChildren(n);
      const type = async () => { while (!full && i < text.length) { words.textContent = text.slice(0, ++i); if (i % 3 === 0) sfx('blip'); await wait(',.?!'.includes(text[i - 1]) ? 80 : 18); } words.textContent = text; full = true; more.hidden = false; };
      void type(); await this.tap(n, () => { if (full) return true; full = true; return false; }); this.el.talk.replaceChildren();
    });
  }
  private panel(build: (close: () => void) => HTMLElement, after?: () => void) {
    if (this.stage.querySelector('.over')) return; this.busy++; this.route = []; this.held = []; this.el.near.hidden = true; const n = h('div', { class: 'over', onclick: (e: globalThis.Event) => { if (e.target === n) close(); } });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }, close = () => { if (!n.isConnected) return; n.remove(); removeEventListener('keydown', esc); this.busy--; this.sync(); after?.(); void this.prizes(); };
    addEventListener('keydown', esc); n.append(build(close)); this.stage.append(n); n.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true }); this.showGoal();
  }
  /** One shop. You see what it is, what it does and what it costs. One press buys it. */
  private shop(name: string, hi: string, who: string | null, tabs: R.Tab[], mine = false) {
    this.panel((close) => {
      const s = this.s, list = h('div', { class: 'goods' }), top = h('div', { class: 'tabs' }), money = h('b', { class: 'px' }); let tab = tabs[0];
      const draw = () => {
        money.textContent = rupees(s.money); top.replaceChildren(...(tabs.length > 1 ? tabs.map((t) => h('button', { class: 'btn small', 'aria-selected': String(t === tab), onclick: () => { tab = t; draw(); } }, t)) : []));
        const items = R.list(tab).filter((x) => (mine ? s.own.includes(x.id) : x.price > 0 || s.own.includes(x.id)));
        list.replaceChildren(...(items.length ? items.map((x) => {
          const own = s.own.includes(x.id), why = own ? '' : R.canBuy(s, x) || (tab === 'Food' && s.food > 97 && !(x as R.Meal).health ? 'full' : ''), eat = tab === 'Snacks' && s.snacks.includes(x.id), on = s.ride === x.id || s.pet === x.id || s.wear === x.id, wearable = own && ['Rides', 'Pets', 'Clothes'].includes(tab);
          const label = eat ? 'In your bag' : wearable ? (on ? (tab === 'Pets' ? 'With you' : 'Using') : 'Use') : own ? 'Yours' : why === 'level' ? `Level ${x.level}` : why === 'order' ? 'Buy the one before' : why === 'full' ? 'You are full' : rupees(x.price);
          return h('div', { class: `good ${own ? 'own' : ''}` }, this.icon(tab, x.id), h('div', null, h('b', null, x.name), h('span', null, x.about)), h('button', { class: `btn small ${own || eat ? '' : 'gold'}`, disabled: !!why || eat || (own && !wearable) || (on && tab !== 'Pets'), onclick: () => { if (own) R.use(s, tab, x.id); else if (!R.buy(s, tab, x.id)) return; sfx(own ? 'ok' : tab === 'Food' ? 'eat' : 'win'); this.dress(); if (tab === 'Home') this.furnish(); this.sync(); draw(); } }, label));
        }) : [h('p', null, 'Nothing here yet.')]));
      };
      draw(); return h('div', { class: 'box shop' }, h('div', { class: 'shoptop' }, who ? h('img', { class: 'face', src: portrait(CAST[who].look, 'happy'), alt: '' }) : null, h('div', null, h('h2', null, name), h('p', null, hi)), money), top, list, h('button', { class: 'btn', onclick: close }, 'Close'));
    });
  }
  private icon(tab: R.Tab, id: string) {
    if (tab === 'Pets') return h('img', { class: 'pic', src: animalUrl(id as R.PetId), alt: '' }); if (tab === 'Clothes') return h('img', { class: 'pic', src: portrait({ ...R.LOOKS[this.s.look], ...R.CLOTHES.find((c) => c.id === id)!.wear }, 'happy'), alt: '' });
    const f = foodUrl(id); if (f) return h('img', { class: 'pic', src: f, alt: '' }); const c = R.RIDES.find((r) => r.id === id)?.color ?? R.DECOR.find((d) => d.id === id)?.paint?.[0] ?? '#b98a5a'; return h('span', { class: 'pic dot', style: `background:${c}` });
  }
  private openBag() { if (!this.busy) this.shop('Your bag', 'Everything you own.', null, ['Clothes', 'Rides', 'Pets', 'Home'], true); }
  private openSettings() {
    if (this.stage.querySelector('.over')) return; const again = h('button', { class: 'btn warn', onclick: () => { if (again.textContent === 'Start over') { again.textContent = 'Really? Everything will be gone. Press again.'; return; } localStorage.removeItem(SAVE); this.quietly = true; location.reload(); } }, 'Start over');
    const faces = h('div', { class: 'looks' }), draw = () => faces.replaceChildren(...R.LOOKS.map((l, i) => h('button', { 'aria-pressed': String(i === this.s.look), 'aria-label': `Look ${i + 1}`, onclick: () => { this.s.look = i; this.dress(); draw(); } }, h('img', { src: portrait(l, 'happy'), alt: '' })))); draw();
    this.panel((close) => openLook(this.world, close, [h('h2', { style: 'font-size:22px' }, R.HERO), faces, h('button', { class: 'btn', onclick: () => { close(); void this.gallery(); } }, 'See all the art'), again]));
  }
  private openPhone(page: Page = 'Home') {
    if (this.busy) return; const w = this.world, s = this.s; let after: (() => void) | null = null;
    this.panel((close) => phone({
      s, atHome: w.room === this.home, photo: (id) => { after = () => void this.scene(id, true); }, go: (id, at) => { after = () => void this.travel(id, at); }, home: () => { after = () => void this.goHome(); }, eat: () => { after = () => void this.dine(); }, trip: () => { after = () => void this.drive2sea(); }, toast: (a, k) => this.toast(a, k), sync: () => this.sync(), save: () => this.save(),
      changed: (what) => { if (what === 'carts') { void this.setCarts(); return; } after = what === 'cafe' ? () => void this.won() : what === 'grow' ? () => void this.grown() : () => void this.moved(); },
    }, page, close), () => { if (after) after(); else void this.beats(); });
  }
  /** You bought a new home. Everybody and everything moves over. */
  private async moved() { const id = this.s.house; this.furnish(false); for (const r of BARE.keys()) this.world.redo(r); this.people(); await this.scene(id === 'own' ? 'house' : id === 'flat' ? 'flat' : 'villa'); await this.goHome(); this.sync(); void this.prizes(); }
  private async dine() {
    if (!L.dinner(this.s)) return; sfx('eat'); this.sync(); const talk: [string, string][] = [['amma', 'Eat. No talking about money at this table.'], ['guddi', 'Baba took the last roti. I saw it. Everyone saw it.'], ['amma', 'More. You are thin. More.'], ['guddi', 'A goat ate my homework. A real goat.']], [who, line] = talk[Math.floor(Math.random() * talk.length)]; await this.say(who, line); this.toast('Dinner together. Tips are up for your next 2 turns', 'up'); void this.prizes();
  }
  /** Everyone into the car, and off to the water. */
  private async drive2sea() {
    if (!L.trip(this.s)) return; const s = this.s, w = this.world, car = [...R.RIDES].reverse().find((r) => r.car && s.own.includes(r.id)); if (!R.rideOf(s).car && car) { s.ride = car.id; this.dress(); } sfx('horn');
    await this.cut(async () => { await ready(); w.travel('city', [17, 31], 'right'); await this.setCarts(); this.light(true); for (const [id, x, y] of [['guddi', 19, 31], ['amma', 20, 31], ['baba', 22, 31]] as const) w.addActor(id, CAST[id].look, 0, x, y, 'down').region = 'city'; this.outing = true; }); this.sync();
    await this.say('guddi', 'THE SEA! It is even bigger than Amma said!'); await this.say('amma', 'When we left this city I thought I would never see this again.'); await this.say('baba', 'Good car. Bad parking.'); this.toast('Your family is very happy', 'up'); void this.prizes();
  }
  private async gallery() { const g = await import('./gallery'); this.busy++; const back = () => { this.busy--; void this.goHome(); }; g.openGallery(this.stage, (id, room) => void this.visit(id, room), back); }
  private async visit(id: string, room: number) {
    const w = this.world, g = await import('./gallery'); this.el.fade.classList.add('on'); await wait(260); await ready(); w.travel(id); w.view = 'walk'; if (room) w.enter(room); w.setHour(10, true); w.cut(); this.el.hud.hidden = true; this.busy = 0; this.quietly = true;
    const bar = g.visitBar(w, room ? ROOMS[room].name : REGIONS.find((r) => r.id === id)!.name, () => { if (!w.room) g.snap(w, w.region.id); bar.remove(); this.el.hud.hidden = false; this.quietly = false; this.route = []; w.view = 'walk'; void this.gallery(); }); this.stage.append(bar); this.showGoal(); this.el.goal.hidden = true; await wait(120); this.el.fade.classList.remove('on');
  }

  /* ---------- going places ---------- */

  private async cut(work: () => void | Promise<void>) { await this.hold(async () => { this.el.fade.classList.add('on'); await wait(260); const was = `${this.world.region.id}${this.world.room}`, out = this.outing; await work(); if (out && `${this.world.region.id}${this.world.room}` !== was) this.people(); this.trail = []; await wait(90); this.el.fade.classList.remove('on'); }); }
  private travel(id: string, at?: Pt, dir?: Dir) { return this.cut(async () => { const w = this.world; if (id !== 'town') await ready(); if (w.region.id !== id) { w.travel(id, at, dir); await this.setCarts(); this.light(true); } else w.enter(0, at ?? [w.region.start[0], w.region.start[1]], dir ?? 'up'); }); }
  private goHome() { return this.cut(async () => { const w = this.world; const x = R.houseOf(this.s); if (x.region !== 'town') await ready(); if (w.region.id !== x.region) { w.travel(x.region); await this.setCarts(); } this.light(true); w.enter(x.room, [exitOf(x.room)[0], exitOf(x.room)[1] - 1], 'up'); }); }
  private spot(id: number) { return this.world.region.places.find((p) => p.id === id); }
  private async door(id: number) {
    const w = this.world, p = w.player, back = () => p.place(p.x, p.y + 1, 'down'), shop = w.region.id === 'town' ? SHOPS[id] : undefined, to = this.spot(id)?.to; this.guided = false;
    if (to) return this.travel(to); if (shop) { sfx('door'); back(); return this.shop(this.spot(id)!.name, shop.hi, shop.who, shop.tabs); }
    if (id === 7 && w.region.id === 'town') { back(); return this.openPhone('Map'); } if (id === 109 || id === 153) { sfx('door'); back(); return this.shop(this.spot(id)!.name, 'Sit anywhere. Eat everything.', id === 109 ? 'waiter' : 'cook', ['Food']); }
    if (id === 118) { if (R.houseOf(this.s).region === 'city') { sfx('door'); return this.cut(() => w.enter(this.home)); } back(); return this.openPhone('Homes'); } if (id === 108 && !this.s.docup) { back(); return this.openPhone('Business'); } if (!ROOMS[id]) { back(); this.toast(id === 11 ? 'Ice cream: sold out. Again.' : 'Closed'); return; }
    sfx('door'); await this.cut(() => w.enter(id));
  }
  private async leave() { const p = this.spot(this.world.room === 119 ? 118 : this.world.room), s = this.world.region.start; sfx('door'); const on = this.guided; await this.cut(() => this.world.enter(0, p ? [p.door[0], p.door[1] + 1] : [s[0], s[1]], 'down')); if (on) { this.guided = true; this.guide(); } }
  private stepped() {
    const w = this.world, p = w.player, t = w.tileAt(p.x, p.y);
    if (w.room === 0 && t === 'D') { const at = w.region.places.find((q) => q.door[0] === p.x && q.door[1] === p.y); if (at) void this.door(at.id); } else if (w.room && t === 'E' && p.y === exitOf(w.room)[1]) void this.leave();
    if (!w.room && this.edge()) return;
    if (!w.room) for (const c of R.SPOTS) if (c.region === w.region.id && this.s.own.includes(c.id) && Math.abs(c.at[0] + 0.5 - p.x) < 2.6 && Math.abs(c.at[1] - p.y) < 2.1 && (this.s.tills[c.id] ?? 0) >= 1) { const n = R.empty(this.s, c.id); sfx('coin'); this.toast(`${c.name}: +${rupees(n)}`, 'up'); this.sync(); }
  }
  /** The roads join up: Phulera, the highway, the city. */
  private edge() {
    const w = this.world, p = w.player, id = w.region.id, r = R.rideOf(this.s), right = p.x >= w.region.land.w - 1, left = p.x <= 0, go = (to: string, at: Pt, dir: Dir) => { this.route = []; this.rolling = true; void this.travel(to, at, dir); return true; };
    if (id === 'town' && right && p.y > 12 && p.y < 17) { if (!r.model) { this.toast('The city is 38 km from here. You need wheels, or take the bus from your phone'); return false; } return go('highway', [1, 3], 'right'); }
    if (id === 'highway' && p.y < 8) { if (right) return go('city', [1, 9], 'right'); if (left) return go('town', [w.town.land.w - 2, 14], 'left'); }
    if (id === 'city' && left && r.model && p.y > 7 && p.y < 13) return go('highway', [46, 5], 'left'); return false;
  }
  /** What the action button does here. */
  private action(): { label: string; run: () => void } | null {
    const w = this.world, p = w.player;
    if (!w.room && (w.region.id === 'town' || w.region.id === 'city')) { const [x, y] = R.BASES[w.region.id].at; if (Math.abs(p.x - x - 0.5) < 2.1 && Math.abs(p.y - y) < 1.6) return w.region.id === 'city' && !this.s.city ? { label: 'Rent this tapri', run: () => this.openPhone('Map') } : { label: `Open the ${['tapri', 'shop', 'café', 'café'][w.region.id === 'town' ? this.s.stage : 0]}`, run: () => void this.work() }; }
    const [dx, dy] = STEP[p.dir], a = w.actorAt(p.x + dx, p.y + dy) ?? (w.overCounter(p.x + dx, p.y + dy) ? w.actorAt(p.x + dx * 2, p.y + dy * 2) : null) ?? [...w.actors.values()].find((q) => q !== p && w.here(q) && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) === 1); return a?.id === 'tikona' ? { label: 'Catch Tikona!', run: () => void this.meet(a.id) } : a ? { label: `Talk to ${CAST[a.id].name}`, run: () => void this.meet(a.id) } : this.inCar() ? { label: 'Horn', run: () => sfx('horn') } : null;
  }
  private act() { if (!this.busy && !this.tapri.shift) this.action()?.run(); }
  private async meet(id: string) {
    const a = this.world.actors.get(id); if (!a || this.busy) return; const p = this.world.player; a.face([p.x, p.y]); p.face([a.x, a.y]); this.guided = false;
    if (id === 'baba') { await this.say('baba', 'Slow feet, fast mouth. Let me fix the feet.'); return this.shop('Baba’s rides', 'Everything rolls. Mostly straight.', 'baba', ['Rides']); }
    const shop = Object.values(SHOPS).find((x) => x.who === id); if (shop) return this.shop(CAST[id].name, shop.hi, id, shop.tabs);
    if (id === 'desk') { const n = L.cure(this.s); if (this.s.health > 95) return this.say('desk', 'You are perfectly healthy. Go away, please. Kindly.'); await this.say('desk', this.s.money >= n ? `The doctor will see you. That is ${rupees(n)}.` : 'You can’t pay? Sit. The doctor will do what he can.'); L.treat(this.s); sfx('good'); this.sync(); this.toast(`Your health is ${Math.round(this.s.health)} of 100`, 'up'); return; }
    if (id === 'amma' && a.room === this.home) { await this.say('amma', this.s.food < 30 ? 'Look at you. When did you last eat?' : this.s.family < 35 ? 'We hardly see you. Sit for a minute.' : CHAT.amma[Math.floor(Math.random() * 3)]); return this.openPhone('Family'); }
    if (id.startsWith('w-')) return this.say(id, this.s.workers[id.slice(2)].skill >= 1.3 ? 'Nobody touches this cart while I am here.' : 'Business is good, boss. My feet are not.'); if (id === 'dhanraj' && this.s.duel) return this.say('dhanraj', `I will make ${rupees(this.s.duel)} before you finish washing your cups.`);
    if (id === 'tikona' || id === 'golu') return this.found(id);
    const l = CHAT[id] ?? ['Nice day for chai.']; await this.say(id, l[Math.floor(Math.random() * l.length)]);
  }
  /** You caught the samosa, or found the panda. Both slip away, and turn up somewhere else a little later. */
  private async found(id: Stray) {
    const l = CHAT[id]; sfx(id === 'tikona' ? 'win' : 'good'); this.away[id] = id === 'tikona' ? 80 : 60; await this.say(id, l[Math.floor(Math.random() * l.length)]); this.world.removeActor(id); this.trot[id] = [];
    if (id === 'tikona') this.toast(`You caught Tikona! He drops ${rupees(L.grab(this.s))} and runs`, 'up'); else { const n = L.bamboo(this.s); this.toast(`Golu shares his bamboo: +12 health. You have found him ${n === 1 ? 'once' : `${n} times`}`, 'up'); } this.sync(); void this.prizes();
  }
  private away: Record<Stray, number> = { tikona: 4, golu: 1 }; private trot: Record<Stray, Pt[]> = { tikona: [], golu: [] }; private rest: Record<Stray, number> = { tikona: 0, golu: 0 };
  /** Tikona sprints away from you and stops to breathe. Golu waddles, and stops because he is Golu. */
  private strays(dt: number) {
    const w = this.world, p = w.player; if (w.room || !['town', 'city'].includes(w.region.id) || this.outing) return; const ok = (x: number, y: number) => w.free(x, y) && w.tileAt(x, y) !== 'D' && !(x === p.x && y === p.y);
    const near = (x: number, y: number, a: number, b: number): Pt => { const k = Math.random() * 6.28, r = a + Math.random() * (b - a); return [Math.round(x + Math.cos(k) * r), Math.round(y + Math.sin(k) * r)]; };
    for (const id of STRAYS) {
      let a = w.actors.get(id); if (a && !w.here(a)) { w.removeActor(id); a = undefined; }
      if (!a) { if ((this.away[id] -= dt) > 0 && !(id === 'tikona' && R.goalOf(this.s)?.stat === 'caught')) continue; for (let i = 0; i < 6; i++) { const at = near(p.x, p.y, 6, 13); if (ok(...at) && path([p.x, p.y], at, ok)) { w.addActor(id, CAST[id].look, 0, at[0], at[1], 'down').region = w.region.id; this.trot[id] = []; this.rest[id] = 1; break; } } continue; }
      const far = Math.abs(a.x - p.x) + Math.abs(a.y - p.y); if (id === 'tikona' && far <= 1 && !this.inCar()) { this.route = []; this.talkTo = null; void this.meet(id); return; } if (a.moving || (this.rest[id] -= dt) > 0) continue;
      if (!this.trot[id].length) { let best: Pt[] = []; for (let i = 0; i < 3; i++) { const to = near(a.x, a.y, 2, id === 'tikona' ? 7 : 5); if (!ok(...to)) continue; const r = path([a.x, a.y], to, ok), end = best.at(-1); if (r && r.length < 14 && (!end || (id === 'tikona' && Math.hypot(to[0] - p.x, to[1] - p.y) > Math.hypot(end[0] - p.x, end[1] - p.y)))) best = r; } this.trot[id] = best; if (!best.length) { this.rest[id] = 0.4; continue; } }
      const [x, y] = this.trot[id].shift()!, d = (Object.keys(STEP) as Dir[]).find((q) => a.x + STEP[q][0] === x && a.y + STEP[q][1] === y); if (!d || !ok(x, y)) { this.trot[id] = []; continue; } a.speed = id === 'tikona' ? 4.4 : 1.5; a.step(d); if (!this.trot[id].length) this.rest[id] = id === 'tikona' ? 1.3 : 3 + Math.random() * 5;
    }
  }
  /** Rent, wages and income. It comes round by itself every few minutes. */
  private async payday() {
    const s = this.s, news = L.payday(s), post = S.payMail(s), sum = news.reduce((a, n) => a + (n.n ?? 0), 0); if (sum) { sfx(sum > 0 ? 'win' : 'coin'); this.toast(`Payday: ${sum > 0 ? '+' : ''}${rupees(sum)} after rent and wages`, sum > 0 ? 'up' : ''); } for (const n of news) if (n.bad || !n.n) this.toast(n.text, n.bad ? 'down' : ''); this.mail(post); this.sync(); if (news.some((n) => n.text.includes('left your'))) await this.setCarts();
    if (s.duel && !this.rivalUp) { this.rivalUp = true; await this.setCarts(); await this.scene('duel'); this.toast(`Dhanraj’s stall is next to yours. He says he will make ${rupees(s.duel)}`); }
  }
  private get due() { return this.s.played - this.s.paid >= L.PAYDAY; }
  private rivalUp = false; private warned = '';
  /** Zero health. The hospital can wake you up, for a price, or you can be born again. */
  private async die(why: string) {
    if (this.quietly) return; this.quietly = true; this.busy++; this.held = []; if (this.tapri.shift) { this.tapri.shift.over = true; loop('pour', 0); loop('stove', 0); mood.fast = false; this.shut(); } sfx('boom'); const { still } = await import('./story'), s = this.s, loss = Math.round(s.money / 3), again = () => { localStorage.setItem(SAVE, JSON.stringify(s)); location.reload(); };
    this.stage.append(h('div', { class: 'died', role: 'alertdialog' }, still('dead', s), h('h2', null, 'You died'), h('p', null, `${why} You lasted ${time(s.played)} and served ${s.stats.cups.toLocaleString('en-IN')} cups.`), h('div', { class: 'two' }, h('button', { class: 'btn gold', onclick: () => { s.money -= loss; s.health = 60; s.food = 50; again(); } }, loss ? `Wake up in hospital, −${rupees(loss)}` : 'Wake up in hospital'), h('button', { class: 'btn', onclick: () => { localStorage.removeItem(SAVE); location.reload(); } }, 'Start a new life'))));
    this.stage.querySelector<HTMLElement>('.died button')?.focus();
  }

  /* ---------- the tapri, through your own eyes ---------- */

  private hud = { time: h('div', { class: 'chip' }), made: h('div', { class: 'chip money' }), combo: h('div', { class: 'chip combo' }), tip: h('div', { class: 'tip', role: 'status' }), order: h('div', { class: 'order' }), rival: h('div', { class: 'chip rival' }), done: h('button', { class: 'btn small', onclick: () => void this.close() }, 'Close early') };
  private lastTip = 0; private orderKey = ''; private step = 0;
  private async work() {
    const s = this.s; if (this.busy) return;
    this.guided = false; this.busy++; this.route = []; this.held = []; const w = this.world, id = R.rollMood(s, Math.random()), m = R.MOODS[id]; this.el.fade.classList.add('on'); this.el.goal.hidden = true; this.el.near.hidden = true; await Promise.all([wait(300), this.tapri.ready]);
    w.setWeather(id === 'rain' ? { rain: 0.8, wet: 0.8, festive: false, fireworks: false } : id === 'mela' ? { rain: 0, wet: 0.1, festive: true, fireworks: true } : { rain: 0, wet: 0.1, festive: false, fireworks: false }); if (id === 'mela') w.setHour(19.2, true);
    const shift = new Shift(s, { mood: id, rand: Math.random, pay: (w.region.id === 'city' ? R.BASES.city.pay : 1) + R.stageOf(s).pay, faces: CROWD.length + 6 + (s.stats.rushes ? GUESTS.length : 0), time: s.stats.rushes ? 100 : 150 }); if (this.front) this.front.visible = false; this.tapri.open(shift, s.stage); this.seller = true; mood.fast = true; this.step = 0; this.orderKey = '';
    const { time, made, combo, tip, order, done, rival } = this.hud; this.el.work.replaceChildren(h('div', { class: 'workbar' }, time, made, this.lifeBox, rival, combo, h('div', { class: 'grow' }), done), tip, order); this.el.work.hidden = false; this.el.hud.hidden = true; this.app.classList.remove('play'); await wait(120); this.el.fade.classList.remove('on'); this.busy--; this.showGoal(); if (this.s.stats.rushes) this.tip(`${m.name} ${m.about}`);
  }
  private tip(t: string) { this.hud.tip.textContent = t; this.hud.tip.classList.remove('show'); void this.hud.tip.offsetWidth; this.hud.tip.classList.add('show'); this.lastTip = performance.now(); }
  private pop(text: string, kind = '') { const at = this.tapri.bubble() ?? [0.5, 0.35], n = h('div', { class: `pop ${kind}`, style: `left:${at[0] * 100}%;top:${Math.max(16, at[1] * 100) + 17}%` }, text); this.el.work.append(n); setTimeout(() => n.remove(), 1300); }
  private report() {
    return {
      event: (e: Event) => {
        if (e.k === 'foam') { sfx('bad'); this.tip('It boiled over! Half the tea is gone. Tap the stove sooner.'); } if (e.k === 'boil') { sfx('good'); this.tip('Boiling! Tap the stove to turn it down.'); } if (e.k === 'spill') this.tip('Spilling! Let go.');
        if (e.k === 'gone') { sfx('bad'); this.tip('They got tired of waiting and left.'); } if (e.k === 'goat') { sfx('goat'); this.tip('A goat! Tap it before it eats a cup.'); } if (e.k === 'ting') { sfx('ting'); this.pop(`Ting! ₹${e.n}`); } if (e.k === 'stolen') this.tip('The goat ate a whole cup.'); if (e.k === 'coin') { sfx('coin'); this.toast(`Rani found ₹${e.n}`, 'up'); } if (e.k === 'come' && e.g.gold) this.tip('A golden customer! Very big tips.'); if (e.k === 'end') void this.close();
      },
      tip: (t: string) => this.tip(t), sound: (k: string) => sfx((k === 'pour' ? 'splash' : k) as Parameters<typeof sfx>[0]),
      served: (why: string) => { const g = this.tapri.shift!.front; this.pop(why === 'good' || why === 'dish' ? CHEERS[Math.floor(Math.random() * CHEERS.length)] : why === 'sugar' ? 'Wrong sugar' : why === 'low' ? 'Half a cup?' : 'Weak tea', why === 'good' || why === 'dish' ? '' : 'weak'); if (g?.stage === 'pay') this.orderKey = ''; },
      changed: (d: number) => { if (d < 0) { this.pop(`₹${-d} short!`, 'weak'); return; } const sh = this.tapri.shift!; this.pop(d > 0 ? `₹${d} too much` : sh.lastTip ? `${this.star ? `${this.star.bye} ` : ''}Tip ₹${sh.lastTip}` : this.star?.bye ?? 'Thank you!', d > 0 ? 'weak' : ''); if (d > 0) this.tip(`You gave ₹${d} too much. They ran.`); else if (sh.combo > 1) sfx('win'); },
      hold: (on: boolean) => loop('pour', on ? 0.16 : 0),
    };
  }
  /** The special customer in front of you, if it is one. */ private star: (typeof GUESTS)[number] | undefined;
  /** Draws the order over the customer's head, and helps out in your first turn. */
  private serve() {
    const sh = this.tapri.shift!, { time, made, combo, order } = this.hud, g = sh.front; const left = Math.ceil(sh.left); time.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; time.classList.toggle('late', left < 16); made.textContent = rupees(sh.earned); const him = this.hud.rival, now = Math.round(this.s.duel * sh.gone); him.hidden = !this.s.duel; him.textContent = `Dhanraj ${rupees(now)} of ${rupees(this.s.duel)}`; him.classList.toggle('won', sh.earned >= this.s.duel); combo.hidden = sh.combo < 2; combo.textContent = `${sh.combo} in a row  ×${times(sh.combo).toFixed(1)}`;
    const at = this.tapri.bubble(); order.hidden = !at || !g; if (g) this.star = GUESTS[g.face - CROWD.length - 6]; loop('stove', sh.pot.water && !sh.pot.cups ? 0.05 : 0.015);
    if (at && g) {
      const pay = g.stage === 'pay', hand = sh.hand.reduce((a, c) => a + c.v, 0), side = pay ? 32 : 20; order.classList.toggle('pay', pay); order.style.left = `${Math.min(100 - side, Math.max(side, at[0] * 100))}%`; order.style.top = `${Math.max(order.offsetHeight + 8, at[1] * this.stage.clientHeight)}px`; const key = `${g.id}${g.stage}${g.want.join()}/${g.eat.join()}${g.gave.length}/${hand}`;
      if (key !== this.orderKey) { this.orderKey = key; const cups = g.want.map((n) => h('span', { class: 'want', 'aria-label': `One cup, ${n} sugar` }, h('i', null), h('b', null, n ? `${n} sugar` : 'no sugar')));
        order.replaceChildren(h('strong', null, `${this.star?.name ?? NAMES[g.id % NAMES.length]}${g.gold ? ' ★' : ''}`), ...(this.star && !pay ? [h('p', { class: 'says' }, this.star.says[g.id % this.star.says.length])] : []), ...(pay ? this.counter(g.bill, g.due, g.gave.length > 0, hand) : [h('div', { class: 'wants' }, ...cups, ...g.eat.map((d) => h('span', { class: 'want' }, h('img', { src: foodUrl(d), alt: '' }), h('b', null, R.DISHES.find((x) => x.id === d)!.name))))]), h('div', { class: 'patience' }, h('i', null))); }
      const bar = order.querySelector<HTMLElement>('.patience i')!; bar.style.width = `${g.heat * 100}%`; bar.classList.toggle('low', g.heat < 0.35);
    }
    if (!this.s.stats.rushes) this.teach(sh);
  }
  /** The money counter: it does the sums, you find the notes. */
  private counter(bill: number, due: number, first: boolean, hand: number) {
    const row = (a: string, n: number, c = '') => h('div', { class: `sum ${c}` }, h('span', null, a), h('b', null, rupees(n))); if (first) return [row('Bill', bill), row('They give', bill + due, 'top'), h('p', null, 'Tap their money')];
    return [row('Give back', due, 'top'), row('In your hand', hand, hand === due ? 'right' : hand > due ? 'over' : ''), h('button', { class: `btn small ${hand === due ? 'gold' : ''}`, disabled: hand < due, onclick: () => this.tapri.change() }, hand < due ? `${rupees(due - hand)} more` : hand > due ? `${rupees(hand - due)} too much` : 'Give change')];
  }
  /** The first turn only: one line at a time, about the very next thing to do. */
  private teach(sh: Shift) {
    const p = sh.pot, g = sh.front, c = sh.tray[0], full = sh.tray.find((x) => x.level >= 0.62); let n = 0, t = '';
    if (g?.stage === 'pay') { if (g.gave.length) [n, t] = [10, 'They are paying. Tap their money to put it in your till.']; else [n, t] = [11, `Give back ₹${g.due}: tap notes and coins in your till on the right, then press Give change.`]; }
    else if (g && !g.want.length && g.eat.length) [n, t] = [12, 'Tap the snack they want, on the shelf at the back.'];
    else if (!p.cups) { if (!p.water) [n, t] = [1, 'Tap the copper pot of water.']; else if (!p.leaf) [n, t] = [2, 'Now the red tin: tea leaves.']; else if (!p.milk) [n, t] = [3, 'Now the milk can.']; else if (!p.boiled) [n, t] = [4, 'Wait for it to boil. Watch the bubbles.']; }
    else if (!c) [n, t] = [5, 'Tap the clay cups to put one on the tray.']; else if (!full) [n, t] = [6, 'Drag the pot to the cup and hold it there. Let go when the cup is nearly full.']; else if (g && !g.want.includes(full.sugar)) [n, t] = [7, 'One sugar: drag the spoon from the sugar tin to the cup.']; else if (g) [n, t] = [8, 'Now drag the cup to your customer.'];
    if (n && (n !== this.step || performance.now() - this.lastTip > 5200)) { this.step = n; this.tip(t); }
  }
  private async close() {
    const sh = this.tapri.shift; if (!sh || this.tapri.busy) return; this.tapri.busy = true; sh.over = true; loop('pour', 0); loop('stove', 0); mood.fast = false; this.hud.order.hidden = true; const r = sh.finish(), s = this.s, duel = L.settleDuel(s, sh.earned), fans = S.cheer(s, sh); const gifts: { fans: number; money: number }[] = []; for (let g = S.gift(s); g; g = S.gift(s)) gifts.push(g); sfx(duel && !duel.won ? 'bad' : 'win');
    const row = (a: string, b: string) => h('div', { class: 'line' }, h('span', null, a), h('b', null, b));
    this.panel((close) => h('div', { class: 'box center' }, h('h2', null, r.record ? 'New record!' : 'Tapri closed'), h('div', { class: 'big' }, `+${rupees(sh.earned)}`), row(`${sh.served} customers, ${sh.cups} cups${sh.plates ? `, ${sh.plates} snacks` : ''}`, rupees(sh.sales)), row('Tips', rupees(sh.tips)), sh.wrong ? row('Too much change given', `−${rupees(sh.wrong)}`) : h('span', null), row('Best run', `${sh.best} in a row`), fans ? row('New followers', `+${fans}`) : h('span', null), ...gifts.map((g) => h('p', { class: 'up' }, `${g.fans.toLocaleString('en-IN')} followers! A tea company pays you ${rupees(g.money)}.`)), duel ? h('p', { class: duel.won ? 'up' : 'lost' }, duel.won ? `You beat Dhanraj! He pays you ${rupees(duel.n)}, in front of everyone.` : `Dhanraj made ${rupees(duel.target)}. He takes ${rupees(-duel.n)} of yours, and laughs.`) : h('span', null), s.food < 25 ? h('p', { class: 'lost' }, 'You are very hungry. Go home and eat something.') : h('span', null), r.level ? h('p', { class: 'up' }, `Level ${r.level}! Here is ${rupees(r.gift)}.`) : h('span', null), h('div', { class: 'two' }, h('button', { class: 'btn gold', onclick: () => { again = true; close(); } }, 'One more turn'), h('button', { class: 'btn', onclick: close }, 'Walk around'))), () => {
      this.shut(); if (duel) { this.world.removeActor('dhanraj'); this.rivalUp = false; } void (async () => { if (this.due) await this.payday(); if (again) void this.work(); else await this.beats(); })();
    }); let again = false;
  }

  /** Back to the street. */
  private shut() { this.tapri.close(); this.seller = false; this.el.work.hidden = true; this.el.hud.hidden = false; this.app.classList.add('play'); this.cash.after(this.lifeBox); if (this.front) this.front.visible = true; this.light(); this.sync(); }

  /* ---------- walking ---------- */

  /** “Walk there”: where the next goal happens. */
  private target(): { room: number; at?: Pt; who?: string; door?: number } {
    const g = R.goalOf(this.s)!, w = this.world, b = R.BASES[w.region.id === 'city' && this.s.city ? 'city' : 'town'].at; if (g.stat === 'ate' || g.stat === 'dined') return { room: this.home, who: 'amma' }; if (g.stat === 'caught') return { room: 0, who: 'tikona' }; if (g.stat === 'car') return { room: 0, who: 'baba' }; if (g.stat === 'rides') return { room: 0, who: 'baba' }; const door = { menu: 5, home: 5, pets: 4, clothes: 10 }[g.stat as string]; return door ? { room: 0, door } : { room: 0, at: [b[0], b[1] + 1] };
  }
  private guide() {
    const w = this.world, p = w.player; if (this.busy) return; const page = ON_PHONE[R.goalOf(this.s)!.stat]; if (page) { this.guided = false; this.openPhone(page); return; } const t = this.target(); if (t.room && w.room !== t.room && w.region.id !== R.houseOf(this.s).region) { this.guided = false; void this.goHome(); return; } if (w.region.id !== 'town' && !t.room && (t.door || t.who)) { this.guided = false; void this.travel('town', [11, 18]); return; }
    if (w.room !== t.room) { const to = w.room ? exitOf(w.room) : this.spot(t.room === 119 ? 118 : t.room)?.door; if (to) this.walk(to); return; }
    if (t.who) { this.talkTo = t.who; this.route = this.beside(t.who) ?? []; return; } const to = t.door ? this.spot(t.door)?.door : t.at; if (!to) return; if (p.x === to[0] && p.y === to[1]) { this.guided = false; return; } this.walk(to);
  }
  private walk(to: Pt) { const w = this.world; this.route = path([w.player.x, w.player.y], to, (x, y) => w.free(x, y) && ((w.tileAt(x, y) !== 'D' || w.room > 0) || (x === to[0] && y === to[1]))) ?? []; }
  private beside(id: string): Pt[] | null {
    const w = this.world, a = w.actors.get(id); if (!a || !w.here(a)) return null; const p: Pt = [w.player.x, w.player.y]; let best: Pt[] | null = null, least = Infinity;
    for (const [dx, dy] of Object.values(STEP)) for (const k of [1, 2]) { if (k === 2 && !w.overCounter(a.x + dx, a.y + dy)) continue; const to: Pt = [a.x + dx * k, a.y + dy * k], r = to[0] === p[0] && to[1] === p[1] ? [] : w.free(...to) && !'DE'.includes(w.tileAt(...to)) ? path(p, to, (x, y) => w.free(x, y) && !'DE'.includes(w.tileAt(x, y))) : null, cost = (r?.length ?? 0) + (dy > 0 ? 2 : dy < 0 ? 4 : 0); if (r && cost < least) { best = r; least = cost; } }
    return best;
  }
  private wander = 0; private quiet = 0;
  update(dt: number) {
    const w = this.world, p = w.player, s = this.s, now = performance.now(); if (!s.won && !this.telling && !this.quietly) s.played += Math.min(1, (now - this.at) / 1000); this.at = now; this.tapri.update(dt); this.company(dt); if (this.tapri.shift && !this.tapri.busy) this.serve(); this.el.work.classList.toggle('still', !this.tapri.shift);
    if ((this.tick += dt) > 1) { R.sell(s, this.tick / 60); if (!this.busy && !this.quietly) { L.live(s, this.tick / 60); this.worry(); } if (!this.seller && !this.busy && !this.quietly && this.due) void this.payday(); this.tick = 0; if (s.manager) for (const c of R.SPOTS) R.empty(s, c.id); if (!this.quietly) { this.sync(); void keepUp(s, () => { if (this.s === s) this.save(); }); } if (!this.busy && !this.quietly && !this.seller && ++this.quiet > 9) { this.quiet = 0; this.mail(); } }
    const car = this.inCar(); if (!car) { this.wheel = null; p.loose = null; w.beam = null; } loop('engine', car && !this.busy ? 0.03 + (this.wheel ? Math.hypot(this.wheel.vx, this.wheel.vz) * 0.012 : 0) : 0); p.sprite.visible = p.shade.visible = !car; if (p.ghost) p.ghost.visible = !car;
    if (!this.busy && w.view === 'walk' && !this.tapri.shift && !this.quietly) this.strays(dt);
    if (this.busy || w.view !== 'walk' || this.tapri.shift) { if (this.wheel && this.busy) this.wheel.vx = this.wheel.vz = 0; return; }
    if ((this.wander += dt) > 1.1) { this.wander = 0; for (const id of ['farmer', 'woman1', 'girl']) { const a = w.actors.get(id); if (!a || !w.here(a) || a.moving || this.talkTo === id || Math.random() > 0.55) continue; const d = (Object.keys(STEP) as Dir[])[Math.floor(Math.random() * 4)], x = a.x + STEP[d][0], y = a.y + STEP[d][1], home = POSTS[id]; if (w.tileAt(x, y) === '=' && w.free(x, y) && !(x === p.x && y === p.y) && Math.abs(x - home[1]) + Math.abs(y - home[2]) < 4) { a.speed = 2.6; a.step(d); } } }
    const moving = p.moving || (!!this.wheel && Math.hypot(this.wheel.vx, this.wheel.vz) > 1.5), act = moving ? null : this.action(); if (!moving) { this.el.near.hidden = !act || this.quietly; if (act) { this.el.near.textContent = act.label; this.talkBtn.textContent = act.label.startsWith('Talk') ? 'TALK' : act.label.startsWith('Catch') ? 'CATCH' : act.label === 'Horn' ? 'HORN' : 'OPEN'; } }
    if (car) { this.steer(dt); return; }
    if (p.moving) return; let dir: Dir | undefined = this.held.at(-1);
    if (dir) { this.route = []; this.talkTo = null; this.thenDo = null; this.guided = false; }
    else if (this.route.length) { const [x, y] = this.route[0]; if (!w.free(x, y)) { this.route = []; if (this.guided) this.guide(); return; } this.route.shift(); dir = (Object.keys(STEP) as Dir[]).find((d) => p.x + STEP[d][0] === x && p.y + STEP[d][1] === y); if (!dir) { this.route = []; return; } }
    else if (this.talkTo) { const id = this.talkTo; this.talkTo = null; const a = w.actors.get(id); if (a && Math.abs(a.x - p.x) + Math.abs(a.y - p.y) <= 2) void this.meet(id); else if (a && id === 'tikona') { const way = this.beside(id); if (way?.length) { this.route = way; this.talkTo = id; } } return; } else if (this.thenDo) { const f = this.thenDo; this.thenDo = null; f(); return; }
    if (!dir) return; const x = p.x + STEP[dir][0], y = p.y + STEP[dir][1]; p.dir = dir; p.speed = w.room ? 5.6 : R.speedOf(s); if (w.free(x, y)) p.step(dir); else p.frame(0);
  }
  private worry() {
    const s = this.s; if (L.dead(s)) { void this.die(this.seller ? 'You worked with nothing in your stomach until you fell down.' : 'You had nothing to eat, and your body gave up.'); return; } const w = s.health < 25 ? 'Your health is very low. Eat, or go to the hospital' : s.food <= 0 ? 'You are starving! Your health is falling' : s.food < 20 ? 'You are hungry. Go home and eat, or buy food at the sweet shop' : ''; if (w && w !== this.warned) { this.toast(w, 'down'); sfx('bad'); } this.warned = w;
  }

  /* ---------- driving ---------- */

  private wheel: { x: number; z: number; vx: number; vz: number; a: number; hurt: number } | null = null; private rolling = false;
  private inCar() { const w = this.world; return !!R.rideOf(this.s).car && !w.room && w.view === 'walk' && !this.tapri.shift && !this.quietly; }
  /** The car rolls, slides a little, and bumps into things. Arrow keys point it; a tap sends it there. */
  private steer(dt: number) {
    const w = this.world, p = w.player, W = w.region.land.w, top = R.speedOf(this.s), face = { right: 0, left: Math.PI, up: Math.PI / 2, down: -Math.PI / 2 }[p.dir];
    let c = this.wheel; if (!c || Math.floor(c.x) !== p.x || Math.floor(c.z) !== p.y) { const v = this.rolling ? top * 0.7 : 0; c = this.wheel = { x: p.x + 0.5, z: p.y + 0.5, vx: STEP[p.dir][0] * v, vz: STEP[p.dir][1] * v, a: c && !this.rolling ? c.a : face, hurt: 0 }; this.rolling = false; } c.hurt -= dt;
    let ix = 0, iz = 0, max = top, grip = 2.6; for (const d of this.held) { ix += STEP[d][0]; iz += STEP[d][1]; }
    if (ix || iz) { this.route = []; this.talkTo = null; this.thenDo = null; this.guided = false; }
    else if (this.route.length) { while (this.route.length > 1 && Math.hypot(this.route[0][0] + 0.5 - c.x, this.route[0][1] + 0.5 - c.z) < 0.6) this.route.shift(); const [tx, tz] = this.route[0], dx = tx + 0.5 - c.x, dz = tz + 0.5 - c.z, d = Math.hypot(dx, dz); if (this.route.length === 1 && d < 0.22) { this.route = []; c.vx = c.vz = 0; } else { ix = dx; iz = dz; max = Math.min(top, 7.5, this.route.length === 1 ? 1.2 + d * 5 : 99); grip = 12; } }
    else if (Math.hypot(c.vx, c.vz) < 1) { if (this.talkTo) { const id = this.talkTo; this.talkTo = null; void this.meet(id); } else if (this.thenDo) { const f = this.thenDo; this.thenDo = null; f(); } }
    const n = Math.hypot(ix, iz) || 1, k = 1 - Math.exp(-dt * (ix || iz ? grip : 3.4)); c.vx += ((ix / n) * max * (ix || iz ? 1 : 0) - c.vx) * k; c.vz += ((iz / n) * max * (ix || iz ? 1 : 0) - c.vz) * k; if (!ix && !iz && Math.hypot(c.vx, c.vz) < 0.15) c.vx = c.vz = 0;
    const open = (x: number, z: number) => { const a = Math.floor(x), b = Math.floor(z); return (a === p.x && b === p.y) || w.free(a, b); }, thud = (v: number) => { if (Math.abs(v) > 4.5 && c.hurt <= 0) { sfx('crash'); c.hurt = 0.5; } this.route = []; };
    const nx = c.x + c.vx * dt, sx = Math.sign(c.vx) * 0.45; if (nx > 0.2 && nx < W - 0.2 && open(nx + (nx + sx > 0 && nx + sx < W ? sx : 0), c.z)) c.x = nx; else { thud(c.vx); c.vx *= -0.25; } const nz = c.z + c.vz * dt, sz = Math.sign(c.vz) * 0.4; if (open(c.x, nz + sz)) c.z = nz; else { thud(c.vz); c.vz *= -0.25; }
    const v = Math.hypot(c.vx, c.vz); if (v > 0.4 && c.vx * ix + c.vz * iz >= 0) { const to = Math.atan2(-c.vz, c.vx), d = Math.atan2(Math.sin(to - c.a), Math.cos(to - c.a)); c.a += d * Math.min(1, dt * 9); p.dir = Math.abs(c.vx) > Math.abs(c.vz) ? (c.vx > 0 ? 'right' : 'left') : c.vz > 0 ? 'down' : 'up'; }
    if (c.hurt <= 0 && v > 2.5 && w.region.hits(c.x, c.z)) { c.hurt = 1.6; c.vx *= -0.5; c.vz *= -0.5; this.s.health = Math.max(0, this.s.health - 4); sfx('crash'); this.toast('Crash! −4 health. Mind the traffic', 'down'); this.sync(); this.worry(); }
    // People on the road jump out of your way.
    if (v > 1) for (const id of ['farmer', 'woman1', 'girl', 'golu', 'tikona']) { const a = w.actors.get(id); if (!a || !w.here(a) || a.moving || Math.hypot(a.x + 0.5 - c.x, a.y + 0.5 - c.z) > 3) continue; const flat = Math.abs(c.vx) > Math.abs(c.vz), d = (flat ? ['up', 'down'] : ['left', 'right']).find((q) => w.free(a.x + STEP[q as Dir][0], a.y + STEP[q as Dir][1])) as Dir | undefined; if (d) { a.speed = 7; a.step(d); } }
    p.loose = [c.x, c.z]; w.beam = new THREE.Vector3(c.x + Math.cos(c.a) * 2.4, 1.1, c.z - Math.sin(c.a) * 2.4); const x = Math.floor(c.x), y = Math.floor(c.z); if (x !== p.x || y !== p.y) { p.x = x; p.y = y; this.stepped(); }
  }
  /** Your ride under you, and your pet a few steps behind. */
  private company(dt: number) {
    const w = this.world, p = w.player, g = p.group.position, out = !w.room && w.view === 'walk' && !this.tapri.shift && !this.quietly; if (this.ride) { this.ride.visible = out; if (out) { this.ride.position.set(g.x, g.y, g.z - 0.02); this.ride.rotation.y = this.wheel && this.inCar() ? this.wheel.a : { right: 0, left: Math.PI, up: Math.PI / 2, down: -Math.PI / 2 }[p.dir]; if (this.inCar()) this.ride.position.z -= 0.1; } } p.sprite.position.y = out && this.ride && !this.inCar() ? 0.24 : 0;
    if (!this.pet) return; const a = this.pet.a; a.group.visible = ((out && !this.inCar()) || w.room === this.home) && w.view === 'walk' && !this.quietly; if (!a.group.visible) return; const end = this.trail.at(-1); if (!end || end.distanceTo(g) > 0.25) this.trail.push(g.clone()); if (end && end.distanceTo(g) > 4) this.trail = [g.clone()]; while (this.trail.length > 5) this.trail.shift();
    a.update(dt); const to = this.trail.length > 4 ? this.trail[0] : g.clone().add(new THREE.Vector3(-0.8, 0, 0.12)), q = a.group.position; if (q.distanceTo(to) > 6) q.copy(to); const dx = to.x - q.x; q.lerp(to, 1 - Math.exp(-dt * 7)); if (Math.abs(dx) > 0.04) a.group.scale.x = Math.sign(dx);
  }
  private controls() {
    const keys: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const press = (d: Dir) => { if (!this.held.includes(d)) this.held.push(d); }, lift = (d: Dir) => { this.held = this.held.filter((x) => x !== d); };
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
      const d = keys[e.key] ?? keys[e.key.toLowerCase()], menu = this.stage.querySelector<HTMLElement>('.over:last-of-type'); if (this.tapri.shift && !menu) return;
      if (d && menu) { if (e.target instanceof HTMLInputElement && e.target.type === 'range') return; e.preventDefault(); moveFocus(menu, STEP[d][0], STEP[d][1]); return; } if (d) { e.preventDefault(); press(d); return; } if (this.busy || menu || e.repeat) return;
      if (['Enter', ' ', 'z'].includes(e.key)) { if (document.activeElement instanceof HTMLButtonElement) return; e.preventDefault(); this.act(); } if (e.key === 'b') this.openBag(); if (e.key === 'm' || e.key === 'p') this.openPhone();
    });
    addEventListener('keyup', (e) => { const d = keys[e.key] ?? keys[e.key.toLowerCase()]; if (d) lift(d); }); addEventListener('blur', () => (this.held = [])); addEventListener('pagehide', () => { if (!this.quietly) this.save(); });
    addEventListener('pointerdown', wake); addEventListener('keydown', wake, { once: true });
    const pad = (d: Dir, c: string, t: string) => h('button', { class: c, tabIndex: -1, 'aria-label': `Walk ${d}`, onpointerdown: (e: globalThis.Event) => { e.preventDefault(); press(d); }, onpointerup: () => lift(d), onpointerleave: () => lift(d), onpointercancel: () => lift(d) }, t);
    this.el.pad.append(h('div', { class: 'dpad' }, pad('up', 'u', '▲'), pad('left', 'l', '◀'), pad('right', 'r', '▶'), pad('down', 'd', '▼')), this.talkBtn);
    const canvas = this.stage.querySelector('canvas')!, at = (e: PointerEvent): Pt => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
    canvas.addEventListener('pointermove', (e) => { if (this.tapri.shift) this.tapri.pointer('move', ...at(e)); }); for (const k of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(k, (e) => { if (this.tapri.shift) this.tapri.pointer('up', ...at(e)); });
    canvas.addEventListener('pointerdown', (e) => {
      (document.activeElement as HTMLElement | null)?.blur?.(); if (this.tapri.shift) { try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } this.tapri.pointer('down', ...at(e)); return; }
      const w = this.world; if (this.busy || w.view !== 'walk') return; const t = w.pick(...at(e)); if (!t) return; const a = w.actorAt(t[0], t[1]) ?? w.actorAt(t[0], t[1] + 1); this.guided = false; this.talkTo = null; this.thenDo = null;
      if (a) { const way = this.beside(a.id); if (way) { this.route = way; this.talkTo = a.id; } return; }
      const base = !w.room && (w.region.id === 'town' || w.region.id === 'city') ? R.BASES[w.region.id].at : null; if (base && (t[0] === base[0] || t[0] === base[0] + 1) && t[1] <= base[1] && t[1] >= base[1] - 1) { this.walk([t[0], base[1] + 1]); this.thenDo = () => this.act(); return; }
      this.walk(w.tileAt(t[0], t[1]) === 'B' && w.tileAt(t[0], t[1] + 1) === 'D' ? [t[0], t[1] + 1] : t);
    });
  }
}
