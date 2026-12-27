import { CAST, CROWD } from '../game/cast';
import { time } from '../game/board';
import * as L from '../game/life';
import * as R from '../game/rules';
import * as S from '../game/social';
import { STORY, type SceneId } from '../game/story';
import { foodUrl } from '../gfx/food';
import { portrait } from '../gfx/sprites';
import { h, rupees } from './dom';
import { boardList, worldBoard } from './share';
import { sfx } from './sound';

export type Page = 'Home' | 'Messages' | 'Business' | 'Winners' | 'Chaifeed' | 'Tiffin' | 'Photos' | 'Map' | 'Carts' | 'Homes' | 'Family' | 'Dhanraj';
export interface PhoneJobs {
  s: R.State; atHome: boolean; photo(id: SceneId): void; go(region: string, at?: [number, number]): void; home(): void;
  changed(what: 'carts' | 'house' | 'cafe' | 'grow'): void; eat(): void; trip(): void; toast(text: string, kind?: string): void; sync(): void; save(): void;
}
const bar = (n: number, c: string) => h('span', { class: `bar ${c}` }, h('i', { style: `width:${Math.round(n)}%` }));

const glyph = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** The apps, in the order they stand on the screen. */
const APPS: [Exclude<Page, 'Home'>, string, string][] = [
  ['Messages', '#2f9e5b', '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>'], ['Business', '#e8a317', '<path d="M4 20h16M6 20v-6h4v6M10 20V9h4v11M14 20V4h4v16"/>'], ['Map', '#3f82c9', '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'], ['Chaifeed', '#c4356e', '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>'],
  ['Carts', '#a3502a', '<path d="M3 9h18M5 9l1 7h12l1-7M4 9l2-4h12l2 4"/><circle cx="8" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>'], ['Tiffin', '#d8542a', '<path d="M6 8h12v12H6zM6 14h12M9 8V5h6v3"/>'], ['Family', '#8b5cc4', '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M2.5 20c0-8 11-8 11 0M15 14c4-1 6.5 2 6.5 6"/>'], ['Homes', '#3a8f8a', '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>'],
  ['Winners', '#b8862a', '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 14v4M8 20h8"/>'], ['Dhanraj', '#3a1638', '<path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z"/>'], ['Photos', '#5a6472', '<path d="M4 6h16v13H4zM4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9.5" r="1.2"/>'],
];
const SCENES: Record<SceneId, string> = { start: 'How it began', taunt: 'The rich man’s car', duel: 'The duel', war: 'War', house: 'Our own door', flat: 'Above the city', villa: 'The top floor', shop: 'Four walls', bigcafe: 'Two floors', company: 'Your name on the glass', close1: 'He heard', close2: 'He is worried', close3: 'He says please', crazy: 'Crazy, crazy', swag: 'The high pour', roast: 'Roast night', end: 'The banyan run' };
/** Your phone: messages, how your business grows, the leaderboard, where to go, who works for you, where you live, how your family is, and how Dhanraj is doing. */
export function phone(j: PhoneJobs, first: Page, close: () => void) {
  const s = j.s, top = h('div', { class: 'apptop' }), clock = time(s.won || s.played), body = h('div', { class: 'goods' }), money = h('b', { class: 'px' }), money2 = h('span', null); let page = first, asking = '', chat = '';
  const row = (name: string, about: string, ...b: (HTMLElement | null)[]) => h('div', { class: 'good' }, h('div', null, h('b', null, name), h('span', null, about)), ...b);
  const btn = (label: string, on: () => void, gold = false, off = false) => h('button', { class: `btn small ${gold ? 'gold' : ''}`, disabled: off, onclick: on }, label), done = () => { sfx('win'); j.sync(); show(); }, leave = (f: () => void) => () => { f(); close(); };
  const badge = (p: Page) => (p === 'Messages' ? S.unread(s) : p === 'Business' ? Number(!s.docup && (R.nextStage(s) ? !R.whyNot(s) : s.money >= L.cafePrice(s))) : p === 'Dhanraj' ? Number(!!s.duel) : 0);
  const pages: Record<Page, () => HTMLElement[]> = {
    Home: () => [h('div', { class: 'wall-clock' }, h('b', null, clock), h('span', null, `${s.won ? 'You beat Dhanraj in this time' : 'Your time so far'}. ${s.fans.toLocaleString('en-IN')} ${s.fans === 1 ? 'follower' : 'followers'}`)), h('div', { class: 'apps' }, ...APPS.map(([p, color, d]) => { const i = h('span', { class: 'app', style: `background:${color}` }), n = badge(p); i.innerHTML = glyph(d); if (n) i.append(h('em', null, String(n))); return h('button', { 'aria-label': n ? `${p}, ${n} new` : p, onclick: () => open(p) }, i, p); }))],
    Messages: () => {
      if (!chat) { const last = new Map<string, R.Msg>(); for (const m of s.inbox) { last.delete(m.who); last.set(m.who, m); } const list = [...last.values()].reverse(); return list.length ? list.map((m) => { const n = s.inbox.filter((x) => x.who === m.who && !x.seen && !x.me).length; return h('button', { class: `thread ${n ? 'new' : ''}`, onclick: () => { chat = m.who; show(); body.scrollTop = 1e6; } }, h('img', { class: 'pic round', src: portrait(CAST[m.who].look, 'calm'), alt: '' }), h('span', null, h('b', null, CAST[m.who].name), h('small', null, m.me ? `You: ${m.text}` : m.text)), n ? h('em', null, String(n)) : null); }) : [h('p', { class: 'hint' }, 'No messages yet. Serve some chai, and people will find you.')]; }
      const all = s.inbox.filter((m) => m.who === chat), open1 = [...all].reverse().find((m) => S.answersTo(m).length); all.forEach((m) => (m.seen = true));
      return [h('div', { class: 'chat' }, ...all.map((m) => h('div', { class: `msg ${m.me ? 'me' : ''}` }, m.text))), open1 ? h('div', { class: 'answers' }, ...S.answersTo(open1).map((a, i) => h('button', { class: 'btn small', disabled: !!open1.ask && i === 0 && s.money < open1.ask, onclick: () => { if (!S.answer(s, open1, i)) return; sfx('blip'); j.sync(); show(); body.scrollTop = 1e6; } }, a.text))) : h('span', null)];
    },
    Business: () => {
      const price = L.cafePrice(s), last = R.STAGES.length - 1, step = (n: number, name: string, about: string, state: 'done' | 'next' | 'later', b: HTMLElement | null) => h('li', { class: state }, h('i', null, state === 'done' ? '✓' : String(n)), h('div', null, h('b', null, name), h('span', null, about)), b);
      return [h('div', { class: 'plan' }, h('b', null, s.docup ? `You won in ${time(s.won)}` : `You are ${Math.floor(L.close(s) * 100)}% of the way to beating Dhanraj`), bar(L.close(s) * 100, 'food'), h('span', null, s.docup ? 'Everything is yours. Keep playing as long as you like.' : 'Grow step by step, then buy his company. The faster, the better.')),
        h('ol', { class: 'steps' }, ...R.STAGES.map((x, i) => { const next = i === s.stage + 1, why = next ? R.whyNot(s) : '', gets = i ? ` People pay ${Math.round(x.pay * 100)}% more, and ${rupees(x.income)} comes in every payday.` : ''; return step(i + 1, x.name, i <= s.stage ? x.about : `${x.about}${gets}${why === 'carts' ? ` You need ${x.carts} ${x.carts === 1 ? 'cart' : 'carts'} first, and have ${s.stats.carts}.` : ''}`, i <= s.stage ? 'done' : next ? 'next' : 'later', i <= s.stage ? null : btn(rupees(x.price), () => { if (R.grow(s)) { sfx('win'); j.sync(); leave(() => j.changed('grow'))(); } }, true, !next || !!why)); }),
          step(last + 2, 'Buy Dhanraj’s company', s.docup ? 'Do Cup, the office, the car and the trousers. It brings ₹40,000 every payday.' : `Do Cup, his office, his car, everything he has. Beat him in duels and the price falls. You have won ${s.wins}.`, s.docup ? 'done' : s.stage === last ? 'next' : 'later', s.docup ? null : btn(rupees(price), () => { if (L.buyCafe(s)) { sfx('win'); j.sync(); leave(() => j.changed('cafe'))(); } }, true, s.stage < last || s.money < price)))];
    },
    Winners: () => [h('p', { class: 'hint' }, 'Who beat Dhanraj fastest?'), worldBoard(s, j.save).out, h('h3', null, 'This device'), boardList(s.won ? undefined : { name: s.nick, secs: s.played }), s.won ? h('p', { class: 'hint' }, `This life: ${time(s.won)}. To go faster, start over in Settings. The board stays.`) : h('p', { class: 'hint' }, 'Your clock runs while you play. It waits during the story and when the game is closed.')],
    Chaifeed: () => { const g = S.nextGift(s); return [h('div', { class: 'good' }, h('img', { class: 'pic round', src: portrait(R.lookOf(s), 'happy'), alt: '' }), h('div', null, h('b', null, `${R.HERO}’s tapri`), h('span', null, `${s.fans.toLocaleString('en-IN')} followers. Tips are up ${Math.round(R.fame(s) * 100)}%`), g ? bar(Math.min(100, (s.fans / g[0]) * 100), 'love') : null)), h('p', { class: 'hint' }, g ? `At ${g[0].toLocaleString('en-IN')} followers a tea company pays you ${rupees(g[1])}. Happy customers and long runs bring followers.` : 'You are the most famous chai in the country.'), ...s.posts.map((x) => h('div', { class: 'good post' }, h('img', { class: 'pic round', src: portrait(CAST[x.who].look, 'happy'), alt: '' }), h('div', null, h('b', null, CAST[x.who].name), h('p', null, x.text), h('span', null, `♥ ${x.likes.toLocaleString('en-IN')}`)))), ...(s.posts.length ? [] : [h('p', { class: 'hint' }, 'Nobody has posted about you yet. Open the tapri.')])]; },
    Tiffin: () => [h('p', { class: 'hint' }, 'Food to wherever you are. It costs a bit more than in the shop.'), h('div', { class: 'good' }, h('div', null, h('b', null, `Food ${Math.round(s.food)} of 100`), bar(s.food, 'food'))), ...R.MEALS.map((m) => { const n = S.delivery(m), full = s.food > 97 && !m.health; return h('div', { class: 'good' }, h('img', { class: 'pic', src: foodUrl(m.id), alt: '' }), h('div', null, h('b', null, m.name), h('span', null, m.about)), btn(full ? 'Full' : rupees(n), () => { if (S.order(s, m.id)) { sfx('eat'); j.sync(); show(); } }, true, full || s.money < n)); })],
    Photos: () => (Object.keys(STORY) as SceneId[]).map((id) => { const seen = s.told.includes(id); return h('div', { class: `good ${seen ? '' : 'dim'}` }, h('div', null, h('b', null, seen ? SCENES[id] : 'Not yet'), h('span', null, seen ? 'Watch it again' : 'Something still has to happen')), btn('Watch', leave(() => j.photo(id)), true, !seen)); }),
    Map: () => {
      const base = R.BASES, can = R.levelOf(s.xp).level >= R.CITY.level && s.money >= R.CITY.price;
      return [row('Home', R.houseOf(s).name, btn('Go', leave(j.home))), row('Your tapri', 'Phulera', btn('Go', leave(() => j.go('town', [base.town.at[0], base.town.at[1] + 1])))),
        s.city ? row('City tapri', 'People pay two and a half times as much', btn('Go', leave(() => j.go('city', [base.city.at[0], base.city.at[1] + 1])))) : row('Rent a tapri in the city', `People pay two and a half times as much. Needs level ${R.CITY.level}`, btn(rupees(R.CITY.price), () => { s.money -= R.CITY.price; s.city = true; s.stats.city = 1; sfx('win'); leave(() => j.go('city', [base.city.at[0], base.city.at[1] + 1]))(); }, true, !can)),
        row('Sweet shop', 'Food, close to your tapri', btn('Go', leave(() => j.go('town', [5, 15])))), row('Hospital', `Your health is ${Math.round(s.health)} of 100`, btn('Go', leave(() => j.go('town', [38, 25])))), row('The city', 'Bus stop by the station', btn('Go', leave(() => j.go('city')))), row('Highway dhaba', 'Big thalis, half way to the city', btn('Go', leave(() => j.go('highway'))))];
    },
    Carts: () => [
      h('p', { class: 'hint' }, 'A cart sells only when somebody runs it. Walk past a cart to empty its till. ' + (s.won || s.stats.carts ? `Next payday in ${time(Math.max(0, L.PAYDAY - (s.played - s.paid)))}.` : 'Workers are paid every payday.')),
      ...R.SPOTS.flatMap((p) => {
        const mine = s.own.includes(p.id), w = s.workers[p.id], locked = p.region === 'city' && !s.city;
        const about = !mine ? `Can earn ${rupees(p.rate)} a minute${p.region === 'city' ? ', in the city' : ''}` : w ? `${w.name} sells ${rupees(R.rateOf(s, p.id))} a minute, for ${rupees(w.wage)} every payday. Till: ${rupees(Math.floor(s.tills[p.id] ?? 0))}` : 'Nobody works here, so it earns nothing';
        const r = row(p.name, about, !mine ? btn(rupees(p.price), () => { if (R.buySpot(s, p.id)) { asking = p.id; j.changed('carts'); done(); } }, true, s.money < p.price || locked) : btn(w ? 'Change' : 'Hire', () => { asking = asking === p.id ? '' : p.id; show(); }, !w), mine ? btn('Go', leave(() => j.go(p.region, [p.at[0], p.at[1] + 1]))) : null);
        const list = asking === p.id && mine ? L.hands(s, p.id).map((x) => h('div', { class: 'good hand' }, h('img', { class: 'pic', src: portrait(CROWD[x.face], 'happy'), alt: '' }), h('div', null, h('b', null, x.name), h('span', null, `${x.skill >= 1.3 ? 'Very good. Chases thieves away' : x.skill >= 1 ? 'Good' : 'Slow, but cheap'}. ${rupees(x.wage)} every payday`)), btn(`Hire`, () => { if (L.hire(s, p.id, x)) { asking = ''; j.toast(`${x.name} now runs your ${p.name.toLowerCase()}`, 'up'); j.changed('carts'); done(); } }, true, s.money < x.wage))) : [];
        return [r, ...list];
      }),
      s.manager ? row('Your manager', `Empties every till for you, for ${rupees(L.MANAGER.wage)} every payday`, btn('Let go', () => { s.manager = false; show(); })) : row('Hire a manager', `Empties every till for you, wherever you are. ${rupees(L.MANAGER.wage)} every payday after that`, btn(rupees(L.MANAGER.price), () => { s.money -= L.MANAGER.price; s.manager = true; done(); }, true, s.stats.carts < 4 || s.money < L.MANAGER.price)),
    ],
    Homes: () => R.HOUSES.map((x, i) => { const now = R.HOUSES.findIndex((y) => y.id === s.house); return row(x.name, i === 0 && now === 0 ? `${x.about} It is ${rupees(L.rentOf(s))} every payday now` : x.about, i <= now ? h('span', { class: 'tag' }, i === now ? 'You live here' : 'Moved out') : btn(rupees(x.price), () => { if (L.buyHouse(s)) { sfx('win'); j.sync(); leave(() => j.changed('house'))(); } }, true, i !== now + 1 || s.money < x.price)); }),
    Family: () => {
      const w = L.wishOf(s), car = R.RIDES.some((r) => r.car && s.own.includes(r.id)), feel = s.family > 75 ? 'Very happy. Customers can tell, and tip more' : s.family > 45 ? 'All right' : s.family > 20 ? 'Worried. You are never home' : 'Very sad';
      return [h('div', { class: 'good' }, ...(['amma', 'baba', 'guddi'] as const).map((k) => h('img', { class: 'pic', src: portrait(CAST[k].look, s.family > 45 ? 'happy' : 'sad'), alt: '' })), h('div', null, h('b', null, feel), bar(s.family, 'love'))),
        row('Dinner together', `Fills you up, and everyone is glad. ${s.ration} ${s.ration === 1 ? 'dinner' : 'dinners'} left in the kitchen`, btn(j.atHome ? 'Eat' : 'At home only', leave(j.eat), true, !j.atHome || s.ration < 1)), row('Fill the kitchen', `${L.PACK.dinners} more dinners. The family eats one every payday`, btn(rupees(L.PACK.price), () => { if (L.buyRation(s)) done(); }, false, s.money < L.PACK.price || s.ration > 20)),
        w ? h('div', { class: 'good' }, h('img', { class: 'pic', src: portrait(CAST[w.who].look, 'shy'), alt: '' }), h('div', null, h('b', null, s.granted ? `${CAST[w.who].name} is so happy` : `${CAST[w.who].name} would love: ${w.name.toLowerCase()}`), h('span', null, s.granted ? 'They will want something else soon.' : `“${w.say}”`)), s.granted ? null : btn(rupees(w.price), () => { if (L.grant(s)) done(); }, true, s.money < w.price)) : row('Nobody wants anything', 'You gave them everything on the list.'),
        row('A drive to the sea', car ? 'Once between two paydays. Everyone gets in' : 'You need a car for this', btn(s.tripRound === s.round ? 'Later' : rupees(L.FUEL), leave(j.trip), true, !car || s.tripRound === s.round || s.money < L.FUEL))];
    },
    Dhanraj: () => {
      const mine = L.worth(s), his = L.hisWorth(s), top = Math.max(mine, his), price = L.cafePrice(s);
      return [h('div', { class: 'good versus' }, h('img', { class: 'face', src: portrait(R.lookOf(s), 'happy'), alt: '' }), h('div', null, h('b', null, `You: ${rupees(mine)}`), bar((mine / top) * 100, 'food'), h('b', null, `Dhanraj: ${rupees(his)}`), bar((his / top) * 100, 'health')), h('img', { class: 'face', src: portrait(CAST.dhanraj.look, mine > his ? 'shock' : 'angry'), alt: '' })),
        row(s.duel ? `Make more than ${rupees(s.duel)} in one turn` : s.docup ? 'He has stopped coming' : 'No duel now', s.duel ? `Win and you take ${rupees(s.duel)}. Lose and he takes a third of yours` : s.docup ? 'He takes the long way round now.' : 'Now and then his stall stands next to yours. Keep selling, and see.'), row(`You have beaten him ${s.wins} ${s.wins === 1 ? 'time' : 'times'}`, 'Every win makes him look small, and the price of his company falls.'),
        s.docup ? row('Everything is yours', 'He was last seen running past the station.') : row('His company', `It costs ${rupees(price)} now`, btn('See the plan', () => open('Business'), true))];
    },
  };
  const open = (p: Page) => { page = p; asking = chat = ''; show(); body.scrollTop = 0; }, frame = h('div', { class: 'device' });
  const show = () => {
    const home = page === 'Home', at = body.scrollTop; frame.classList.toggle('home', home); money.textContent = rupees(s.money); money2.textContent = home ? rupees(s.money) : ''; top.hidden = home;
    top.replaceChildren(h('button', { class: 'back', 'aria-label': 'Back', onclick: () => { if (chat) { chat = ''; show(); } else open('Home'); } }, '‹'), h('h2', null, chat ? CAST[chat].name : page), money); body.replaceChildren(...pages[page]()); body.scrollTop = at;
  };
  show(); frame.append(h('div', { class: 'status' }, h('span', null, clock), h('i', { class: 'notch' }), money2), top, body, h('div', { class: 'chin' }, h('button', { onclick: () => (page === 'Home' ? close() : open('Home')) }, 'Home'), h('button', { onclick: close }, 'Close'))); return frame;
}
