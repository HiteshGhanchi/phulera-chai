import { rng } from '../gfx/noise';
import { cupPrice, HOUSES, houseOf, SPOTS, stageOf, STAGES, type House, type Meal, type State, type Worker } from './rules';

/** Hunger, health, family, rent, workers and Dhanraj. Nothing here touches the screen, so a robot can live a whole life in the tests. */

const keep = (n: number) => Math.max(0, Math.min(100, n));
/** Time passes, and you get hungry: a full stomach lasts about nine minutes. Well fed, you heal. Hungry, your health falls, and at zero you die. */
export function live(s: State, minutes: number) {
  for (let left = minutes; left > 0; left -= 0.1) { const m = Math.min(0.1, left); s.food = keep(s.food - 11 * m); s.health = keep(s.health + m * (s.food <= 0 ? -25 : s.food < 20 ? -6 : s.food > 60 ? 8 : 0)); }
}
export const dead = (s: State) => s.health <= 0;
export const eat = (s: State, m: Pick<Meal, 'food' | 'health'>) => { s.food = keep(s.food + m.food); s.health = keep(s.health + (m.health ?? 0)); s.stats.ate++; };

/* ---------- home and family ---------- */

export const PACK = { dinners: 4, price: 100 };
export const buyRation = (s: State) => { if (s.money < PACK.price || s.ration > 20) return false; s.money -= PACK.price; s.ration += PACK.dinners; return true; };
/** Everybody eats together. It costs one dinner from the kitchen, and people tip a cheerful man more. */
export const dinner = (s: State) => { if (s.ration < 1) return false; s.ration--; s.ate = true; s.family = keep(s.family + 5); s.rested = 2; s.stats.dined++; eat(s, { food: 65, health: s.house === 'villa' ? 25 : s.house === 'flat' ? 15 : 6 }); return true; };
export interface Wish { who: 'amma' | 'baba' | 'guddi'; name: string; say: string; price: number }
export const WISHES: Wish[] = [
  { who: 'guddi', name: 'A kite', say: 'Everyone has a kite. Everyone. I counted.', price: 40 }, { who: 'baba', name: 'Knee oil', say: 'My knee is telling me the weather again.', price: 90 }, { who: 'amma', name: 'Glass bangles', say: 'No, no, I don’t need any. The green ones.', price: 120 },
  { who: 'guddi', name: 'School bag', say: 'My bag has more tape than bag.', price: 350 }, { who: 'baba', name: 'A radio', say: 'How will I shout at the cricket if I can’t hear it?', price: 700 }, { who: 'amma', name: 'A new saree', say: 'This one still has two good years. One, maybe.', price: 900 },
  { who: 'guddi', name: 'Dance classes', say: 'Watch. Watch me. You weren’t watching.', price: 2000 }, { who: 'amma', name: 'A washing machine', say: 'The neighbour has one. It sings when it is done.', price: 6000 }, { who: 'baba', name: 'New glasses', say: 'I greeted a goat just now. Politely.', price: 3000 },
  { who: 'guddi', name: 'A computer for school', say: 'It is for homework. Mostly for homework.', price: 14000 }, { who: 'amma', name: 'Gold earrings', say: 'I sold mine the week we left the city. It is nothing.', price: 25000 }, { who: 'baba', name: 'A holiday in the hills', say: 'I have never seen snow. I hear it is cold.', price: 40000 },
];
/** Nobody wants anything forever: after the last one they are simply happy. */
export const wishOf = (s: State): Wish | undefined => WISHES[s.wish];
export function grant(s: State) { const w = wishOf(s); if (!w || s.granted || s.money < w.price) return false; s.money -= w.price; s.granted = true; s.family = keep(s.family + 18); return true; }
/** A drive together, once between two paydays. */
export const FUEL = 300;
export function trip(s: State) { if (s.tripRound === s.round || s.money < FUEL) return false; s.money -= FUEL; s.tripRound = s.round; s.family = keep(s.family + 25); s.stats.trip++; return true; }
export const RENT = 40;
export const rentOf = (s: State) => (s.house !== 'rent' ? 0 : s.told.includes('war') ? RENT * 5 : RENT);
export const nextHouse = (s: State): House | undefined => HOUSES[HOUSES.findIndex((x) => x.id === s.house) + 1];
export function buyHouse(s: State) { const n = nextHouse(s); if (!n || s.money < n.price) return null; s.money -= n.price; s.house = n.id; s.owe = 0; s.stats.house++; s.family = keep(s.family + 30); return n; }
export const cure = (s: State) => Math.max(20, Math.round((100 - s.health) * (3 + s.stats.carts * 6)));
/** The doctor. If you can't pay, he still helps a little. */
export function treat(s: State) { const n = cure(s); if (s.money >= n) { s.money -= n; s.health = 100; return n; } s.health = Math.max(s.health, 45); return 0; }

/* ---------- workers ---------- */

const NAMES = ['Asha', 'Imran', 'Meena', 'Raju', 'Farida', 'Gopal', 'Tara', 'Salim', 'Jyoti', 'Vikram', 'Lata', 'Anwar', 'Sunita', 'Bittu', 'Noor', 'Kamal'];
/** Three people who want this job now. Better ones ask for more. */
export function hands(s: State, id: string): Worker[] {
  const at = SPOTS.findIndex((p) => p.id === id), r = rng(s.round * 31 + at * 7 + 5), start = Math.floor(r() * NAMES.length);
  return [0.8, 1, 1.3].map((base, i) => { const skill = Math.round((base + r() * 0.2) * 10) / 10; return { name: NAMES[(start + i * 5) % NAMES.length], face: Math.floor(r() * 16), skill, wage: Math.max(20, Math.round((SPOTS[at].rate * 2.6 * skill * skill) / 10) * 10) }; });
}
export function hire(s: State, id: string, w: Worker) { if (!s.own.includes(id) || s.money < w.wage) return false; s.money -= w.wage; s.workers[id] = w; s.stats.hired++; return true; }
export const fire = (s: State, id: string) => { delete s.workers[id]; };
export const MANAGER = { price: 9000, wage: 1200 };

/* ---------- Dhanraj ---------- */

/** What his whole company costs: Do Cup, the office, the car, everything. Buying it wins the game. */
export const CAFE = 80000;
/** Every time you beat him in public, his price drops. After Pappu's roast it drops once more. */
export const cafePrice = (s: State) => Math.round((CAFE * Math.max(0.5, 1 - s.wins * 0.04) * (s.told.includes('roast') ? 0.9 : 1)) / 1000) * 1000;
export function buyCafe(s: State) { const n = cafePrice(s); if (s.docup || s.stage < STAGES.length - 1 || s.money < n) return false; s.money -= n; s.docup = true; s.won = Math.max(1, Math.round(s.played)); s.stats.docup = 1; s.duel = 0; s.family = 100; return true; }
/** After a turn: did you make more than him? */
export function settleDuel(s: State, earned: number) {
  if (!s.duel) return null; const target = s.duel, won = earned >= target, n = won ? target : -Math.min(s.money, Math.round(earned * 0.3)); s.money += n; s.duel = 0; if (won) { s.wins++; s.stats.duels++; } return { won, target, n };
}

/** From 0 to 1: how close you are to taking everything back. Each step of the business is a fifth; the rest is the money for his company. */
export const close = (s: State) => (s.docup ? 1 : s.stage * 0.2 + (s.stage < STAGES.length - 1 ? 0.2 * Math.min(1, s.money / STAGES[s.stage + 1].price) : 0.4 * Math.min(1, s.money / cafePrice(s))));

/** The runaway samosa drops his savings when you catch him. */
export function grab(s: State) { const n = Math.round(cupPrice(s) * 6 * (1 + s.stage)); s.money += n; s.stats.caught++; return n; }
/** Golu shares his bamboo. It is not tasty, but it is healthy. */
export function bamboo(s: State) { s.stats.golu++; s.health = keep(s.health + 12); s.food = keep(s.food + 8); return s.stats.golu; }
/** Seconds of play between two paydays. */
export const PAYDAY = 240;
export interface News { text: string; n?: number; bad?: boolean }
/** Rent, wages, and what your tables made. There are no days: this comes round every few minutes while you play. */
export function payday(s: State, r: () => number = Math.random) {
  const news: News[] = [], say = (text: string, n?: number, bad = false) => news.push({ text, n, bad }); s.round++; s.paid = s.played;
  if (!s.ate) { if (s.ration > 0) { s.ration--; s.family = keep(s.family - 2); } else { s.family = keep(s.family - 14); say('The kitchen is empty. Your family is hungry', undefined, true); } } s.ate = false; s.family = keep(s.family - 3);
  const made = stageOf(s).income; if (made) { s.money += made; say(`Your ${stageOf(s).name.toLowerCase().replace('your own ', '')}`, made); }
  const rent = rentOf(s); if (rent) { const due = rent + s.owe, paid = Math.min(s.money, due); s.money -= paid; s.owe = due - paid; say(s.owe ? `Rent. You still owe Dhanraj ₹${s.owe}` : 'Rent, to Dhanraj', -paid, s.owe > 0); if (s.owe > rent * 2) s.family = keep(s.family - 8); }
  let wages = 0; for (const [id, w] of Object.entries(s.workers)) { if (s.money >= w.wage) { s.money -= w.wage; wages += w.wage; } else { delete s.workers[id]; say(`${w.name} was not paid, and left your ${SPOTS.find((p) => p.id === id)!.name.toLowerCase()}`, undefined, true); } } if (wages) say('Wages for your workers', -wages);
  if (s.manager) { if (s.money >= MANAGER.wage) { s.money -= MANAGER.wage; say('Your manager', -MANAGER.wage); } else { s.manager = false; say('Your manager was not paid, and left', undefined, true); } }
  if (s.docup) { s.money += 40000; say('Do Cup and the rest of his company', 40000); }
  if (s.told.includes('war') && !s.docup && r() < 0.3) {
    const full = SPOTS.filter((p) => (s.tills[p.id] ?? 0) > 50).sort((a, b) => s.tills[b.id] - s.tills[a.id])[0];
    if (full) { const w = s.workers[full.id]; if (w && w.skill >= 1.3) say(`Dhanraj’s men came to your ${full.name.toLowerCase()}. ${w.name} chased them away with a ladle`); else { const n = Math.round(s.tills[full.id] * 0.5); s.tills[full.id] -= n; say(`Dhanraj’s men took ₹${n.toLocaleString('en-IN')} from your ${full.name.toLowerCase()}. A better worker would stop them`, undefined, true); } }
  }
  if (s.granted) { s.granted = false; s.wish++; }
  if (!s.docup && s.stats.rushes >= 3 && !s.duel && (s.stats.duels === 0 || r() < 0.55)) s.duel = Math.max(60, Math.round((s.stats.rush * (0.55 + r() * 0.3)) / 10) * 10);
  return news;
}
/** What you are worth, next to Dhanraj. He shrinks when you win. */
export const worth = (s: State) => s.money + SPOTS.reduce((a, p) => a + (s.own.includes(p.id) ? p.price : 0), 0) + houseOf(s).price + STAGES.slice(1, s.stage + 1).reduce((a, x) => a + x.price, 0) + (s.docup ? CAFE : 0);
export const hisWorth = (s: State) => Math.round(1000000 * Math.max(0.4, 1 - s.wins * 0.03) - (s.docup ? CAFE : 0));
