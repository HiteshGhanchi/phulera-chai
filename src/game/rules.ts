import type { Look } from '../gfx/sprites';

/** Prices, upgrades and prizes. Nothing here touches the screen, so a robot can play it in the tests. */

/** The hero. Change the name here and it changes everywhere. */
export const HERO = 'Narendra';
export const LOOKS: Look[] = [
  { skin: '#a86f45', hair: '#1d1418', hairStyle: 'spiky', top: '#e8a317', bottom: '#2f4a7a', outfit: 'shirt', neck: '#c4303a', stubble: true, iris: '#a5551c' },
  { skin: '#b57b4f', hair: '#2a1d17', hairStyle: 'side', top: '#3d79b8', bottom: '#3a3448', outfit: 'shirt', neck: '#e8a317', iris: '#6a4a1c' },
  { skin: '#8a5636', hair: '#17101a', hairStyle: 'curly', top: '#2f8f7a', bottom: '#4a3a34', outfit: 'shirt', neck: '#f0c04a', stubble: true },
  { skin: '#c28d60', hair: '#33221a', hairStyle: 'wavy', top: '#c4485a', bottom: '#33415c', outfit: 'shirt', neck: '#2f6b8f', glasses: true },
];

export type Tab = 'Rides' | 'Chai' | 'Menu' | 'Pets' | 'Clothes' | 'Home' | 'Snacks' | 'Food';
interface Thing { id: string; name: string; price: number; about: string; level?: number }
export interface Ride extends Thing { speed: number; model?: 'scooter' | 'bike' | 'cycle' | 'hatch' | 'sedan' | 'suv'; color?: string; /** You sit inside and steer. */ car?: boolean }
export const RIDES: Ride[] = [
  { id: 'feet', name: 'Chappals', price: 0, speed: 5.4, about: 'You already own these.' },
  { id: 'shoes', name: 'Running shoes', price: 200, speed: 6.4, about: 'Noticeably faster.' },
  { id: 'cycle', name: 'Cycle', price: 900, speed: 7.6, model: 'cycle', color: '#c4383a', about: 'Ring ring. Move, uncle.' },
  { id: 'scooter', name: 'Scooter', price: 4000, speed: 9, model: 'scooter', color: '#c4485a', about: 'Very fast. Very pink.', level: 3 },
  { id: 'bike', name: 'Motorbike', price: 16000, speed: 10.6, model: 'bike', color: '#26283a', about: 'The whole town looks up.', level: 5 },
  { id: 'hatch', name: 'Small car', price: 35000, speed: 9.5, model: 'hatch', color: '#d9485f', car: true, about: 'Four doors, one roof, the whole family inside.', level: 6 },
  { id: 'sedan', name: 'Long car', price: 80000, speed: 12, model: 'sedan', color: '#e8ebee', car: true, about: 'Quiet, white, and very quick.', level: 7 },
  { id: 'suv', name: 'Big jeep', price: 160000, speed: 14, model: 'suv', color: '#26303f', car: true, about: 'Bigger than Dhanraj’s. That is the point.', level: 8 },
];
export const TRAYS: Thing[] = [3, 4, 5, 6, 8].map((n, i) => ({ id: `tray${n}`, name: `Tray for ${n} cups`, price: [0, 180, 800, 3000, 11000][i], about: i ? 'Room for more cups at once.' : 'Your first tray.' }));
export const CUPS = [3, 4, 5, 6, 8];
export const RECIPES: (Thing & { cup: number })[] = [
  { id: 'plain', name: 'Plain chai', price: 0, cup: 12, about: '₹12 a cup.' },
  { id: 'adrak', name: 'Adrak chai', price: 350, cup: 16, about: 'Ginger. ₹16 a cup.' },
  { id: 'elaichi', name: 'Elaichi chai', price: 1600, cup: 23, about: 'Cardamom. ₹23 a cup.' },
  { id: 'masala', name: 'Masala chai', price: 6000, cup: 34, about: 'The secret mix. ₹34 a cup.' },
  { id: 'kesar', name: 'Kesar chai', price: 20000, cup: 52, about: 'Real saffron. ₹52 a cup.' },
];
/** What you sell with the chai. `sell` is the price of one plate. */
export const DISHES: (Thing & { sell: number })[] = [
  { id: 'm-biscuit', name: 'Butter biscuits', price: 120, sell: 8, about: 'People order them with chai. ₹8 a plate.' },
  { id: 'm-samosa', name: 'Samosa', price: 600, sell: 16, about: 'Hot and crisp. ₹16 a plate.' },
  { id: 'm-maska', name: 'Bun maska', price: 2800, sell: 26, about: 'Soft bun, too much butter. ₹26 a plate.' },
  { id: 'm-vada', name: 'Vada pav', price: 9000, sell: 40, about: 'With the green chilli. ₹40 a plate.' },
  { id: 'm-jalebi', name: 'Hot jalebi', price: 26000, sell: 65, about: 'Straight out of the pan. ₹65 a plate.' },
];
/** Some people pay by phone. The box says it out loud, and there is no change to count. */
export const TING: Thing = { id: 'ting', name: 'TingPay sound box', price: 900, about: 'Some people pay by phone. Ting! No change to count.' };
export type PetId = 'hen' | 'cat' | 'dog' | 'goat' | 'monkey';
export const PETS: (Thing & { id: PetId; pet: string })[] = [
  { id: 'hen', name: 'Hen', pet: 'Rani', price: 400, about: 'Rani lays a coin now and then while you work.' },
  { id: 'cat', name: 'Cat', pet: 'Malai', price: 1200, about: 'People pet Malai, so they wait longer.' },
  { id: 'dog', name: 'Dog', pet: 'Tiger', price: 2500, about: 'Tiger barks. No goat comes near your cups.' },
  { id: 'goat', name: 'Goat', pet: 'Badshah', price: 5000, about: 'Other goats respect Badshah, and people smile.' },
  { id: 'monkey', name: 'Monkey', pet: 'Chhotu', price: 14000, about: 'Chhotu does tricks. Tips go up by a quarter.' },
];
export interface Cloth extends Thing { wear: Partial<Look> }
export const CLOTHES: Cloth[] = [
  { id: 'own', name: 'Your own clothes', price: 0, about: 'Clean, mostly.', wear: {} },
  { id: 'tee', name: 'Mango tee', price: 200, about: 'Loud and happy.', wear: { neck: undefined, top: '#f2b21c', bottom: '#33415c', outfit: 'tee', accent: '#e2521a' } },
  { id: 'cap', name: 'Cricket cap set', price: 640, about: 'Howzat.', wear: { neck: undefined, top: '#3f8fd0', bottom: '#f4efe2', outfit: 'tee', hairStyle: 'cap', accent: '#1f3a6e' } },
  { id: 'dj', name: 'DJ look', price: 1700, about: 'Headphones, always on.', wear: { neck: undefined, top: '#2a2438', bottom: '#26283a', outfit: 'tee', accent: '#e86a8a', phones: true, glasses: true } },
  { id: 'kurta', name: 'Silk kurta', price: 2000, about: 'For the festival, or for Tuesday.', wear: { neck: undefined, top: '#8d2f6a', bottom: '#f4efe2', outfit: 'kurta', accent: '#f2c84a' } },
  { id: 'rider', name: 'Rider look', price: 4000, about: 'Helmet and jacket.', wear: { neck: undefined, top: '#26283a', bottom: '#3a3f4e', outfit: 'coat', hairStyle: 'helmet', accent: '#c4302a' } },
  { id: 'boss', name: 'Boss suit', price: 9000, about: 'You sell chai. In this.', wear: { neck: undefined, top: '#2b3550', bottom: '#2b3550', outfit: 'coat', accent: '#d7263d', glasses: true } },
  { id: 'raja', name: 'Maharaja', price: 25000, about: 'Gold, head to toe.', wear: { neck: undefined, top: '#e8b52a', bottom: '#f7efe0', outfit: 'kurta', hairStyle: 'turban', accent: '#c4283a' } },
];
/** Letters go into the room's drawing (see rooms.ts): which letter, and where. */
export interface Decor extends Thing { put: [string, number, number][]; paint?: [string, string] }
export const DECOR: Decor[] = [
  { id: 'plant', name: 'Money plant', price: 150, about: 'It is alive. So far.', put: [['P', 9, 0]] },
  { id: 'paint', name: 'Fresh blue paint', price: 470, about: 'No more peeling walls.', put: [], paint: ['#a9d3dc', '#3f7fa6'] },
  { id: 'shelf', name: 'Bookshelf', price: 880, about: 'Mostly comics.', put: [['S', 6, 0]] },
  { id: 'tv', name: 'Television', price: 1500, about: 'Amma picks the channel.', put: [['a', 5, 0]] },
  { id: 'fridge', name: 'Fridge', price: 2600, about: 'Cold water. Finally.', put: [['V', 4, 0]] },
  { id: 'sofa', name: 'Sofa and table', price: 4500, about: 'Nobody may sit on it for a month.', put: [['L', 7, 0], ['L', 8, 0], ['t', 8, 2]] },
  { id: 'dining', name: 'Dining set', price: 7500, about: 'Dinner off the floor.', put: [['o', 1, 4], ['O', 2, 4], ['o', 3, 4]] },
  { id: 'pc', name: 'Gaming corner', price: 12000, about: 'Guddi has already claimed it.', put: [['X', 9, 3], ['j', 9, 4]] },
  { id: 'gold', name: 'Royal walls and flowers', price: 25000, about: 'The neighbours are talking.', put: [['f', 3, 6], ['f', 7, 6]], paint: ['#f6d9a0', '#a3262a'] },
];
export interface Snack extends Thing { effect: 'fast' | 'tips' | 'time' }
export const SNACKS: Snack[] = [
  { id: 'jalebi', name: 'Hot jalebi', price: 60, about: 'Your next tea boils twice as fast.', effect: 'fast' },
  { id: 'laddoo', name: 'Laddoo box', price: 90, about: 'Tips up by a third in your next turn.', effect: 'tips' },
  { id: 'lassi', name: 'Big lassi', price: 120, about: '20 more seconds in your next turn.', effect: 'time' },
];

/** Eaten on the spot. `food` and `health` are points out of a hundred. */
export interface Meal extends Thing { food: number; health?: number }
export const MEALS: Meal[] = [
  { id: 'banana', name: 'Two bananas', price: 10, food: 14, about: 'Fills you a little.' },
  { id: 'samosa', name: 'Samosa plate', price: 24, food: 30, about: 'Fills you nicely.' },
  { id: 'thali', name: 'Full thali', price: 70, food: 75, about: 'Fills you right up.' },
  { id: 'poha', name: 'Poha', price: 20, food: 24, about: 'Light, with peanuts and lemon.' },
  { id: 'dosa', name: 'Masala dosa', price: 55, food: 55, about: 'Longer than the plate.' },
  { id: 'biryani', name: 'Biryani', price: 140, food: 90, health: 4, about: 'There is one egg inside. Find it.' },
  { id: 'kulfi', name: 'Kulfi', price: 30, food: 10, health: 3, about: 'Eat it before the sun does.' },
  { id: 'coconut', name: 'Coconut water', price: 60, food: 8, health: 12, about: 'Good for your health.' },
];

/** Carts that sell while you do something else. `rate` is rupees a minute. The till holds two hours. Nobody sells without a worker. */
export interface Spot extends Thing { region: 'town' | 'city'; at: [number, number]; rate: number }
export const SPOTS: Spot[] = [
  { id: 'bazaar', name: 'Bazaar cart', region: 'town', at: [21, 16], price: 400, rate: 60, about: '' },
  { id: 'college', name: 'College cart', region: 'town', at: [19, 9], price: 1300, rate: 150, about: '' },
  { id: 'bus', name: 'Bus stand cart', region: 'town', at: [18, 27], price: 3500, rate: 360, about: '' },
  { id: 'office', name: 'Office cart', region: 'town', at: [27, 9], price: 8500, rate: 800, about: '' },
  { id: 'hospital', name: 'Hospital cart', region: 'town', at: [37, 25], price: 17000, rate: 1500, about: '' },
  { id: 'station', name: 'Station cart', region: 'city', at: [5, 21], price: 26000, rate: 2400, about: '' },
  { id: 'tower', name: 'Office tower cart', region: 'city', at: [17, 6], price: 38000, rate: 3400, about: '' },
  { id: 'mall', name: 'Mall cart', region: 'city', at: [31, 21], price: 54000, rate: 4800, about: '' },
  { id: 'cinema', name: 'Cinema cart', region: 'city', at: [41, 6], price: 75000, rate: 6400, about: '' },
  { id: 'sea', name: 'Sea front cart', region: 'city', at: [44, 30], price: 100000, rate: 8200, about: '' },
];
export const TILL = 120;
/** Your tapris: the left square, and how much more people pay there. */
export const BASES = { town: { at: [12, 17] as [number, number], pay: 1 }, city: { at: [14, 21] as [number, number], pay: 2.5 } };
export type Region = keyof typeof BASES;
export type HouseId = 'rent' | 'own' | 'flat' | 'villa';
export interface House extends Thing { id: HouseId; room: number; region: Region }
/** Where your family lives. Dhanraj owns the first one. */
export const HOUSES: House[] = [
  { id: 'rent', name: 'Rented room', price: 0, room: 6, region: 'town', about: 'Dhanraj owns it, and he wants his rent.' },
  { id: 'own', name: 'The same house, but yours', price: 6000, room: 6, region: 'town', about: 'Buy it from Dhanraj. No more rent, ever.' },
  { id: 'flat', name: 'Sea View flat', price: 60000, room: 118, region: 'city', about: 'In the city. Eating here gives you more health.' },
  { id: 'villa', name: 'Sea View, the whole top floor', price: 250000, room: 119, region: 'city', about: 'The biggest home in the city.' },
];
/** Someone who runs a cart. `skill` 1 is normal. They are paid every payday. */
export interface Worker { name: string; face: number; skill: number; wage: number }
export const CITY = { level: 4, price: 4000 };
/** How your business grows. `pay` is how much more people pay, `income` comes in every payday from the tables you don't serve yourself, `carts` is how many you need first. */
export interface Stage extends Thing { pay: number; income: number; carts: number; sign: string }
export const STAGES: Stage[] = [
  { id: 'tapri', name: 'Tapri', price: 0, pay: 0, income: 0, carts: 0, sign: '', about: 'One stove, one street.' },
  { id: 'shop', name: 'Chai shop', price: 1200, pay: 0.25, income: 300, carts: 1, sign: 'NARENDRA CHAI', about: 'Real walls and a sign, right by your tapri.' },
  { id: 'cafe', name: 'Big café', price: 7000, pay: 0.5, income: 2000, carts: 3, sign: 'NARENDRA CAFÉ', about: 'Two floors, and a line down the street.' },
  { id: 'company', name: 'Your own company', price: 24000, pay: 0.8, income: 8000, carts: 4, sign: 'NARENDRA CHAI CO.', about: 'A glass office with your name on it.' },
];
export const stageOf = (s: State) => STAGES[s.stage];
export const nextStage = (s: State): Stage | undefined => STAGES[s.stage + 1];
/** Builds the next step of your business. Says what is missing if you can't yet. */
export const whyNot = (s: State): '' | 'carts' | 'money' => { const n = nextStage(s); return !n ? '' : s.stats.carts < n.carts ? 'carts' : s.money < n.price ? 'money' : ''; };
export function grow(s: State) { const n = nextStage(s); if (!n || whyNot(s)) return null; s.money -= n.price; s.stage++; s.stats.stage = s.stage; return n; }

export type Stat = 'cups' | 'rushes' | 'combo' | 'rush' | 'coins' | 'carts' | 'home' | 'gold' | 'dined' | 'stage' | 'rides' | 'pets' | 'clothes' | 'city' | 'ate' | 'hired' | 'house' | 'duels' | 'car' | 'trip' | 'docup' | 'menu' | 'dishes' | 'caught' | 'golu';
/** One line in the phone. `ask` waits for your answer. */
export interface Msg { id: number; who: string; me?: boolean; text: string; key?: string; ask?: number; seen?: boolean }
export interface Post { who: string; text: string; likes: number }
export interface State {
  look: number; money: number; xp: number; /** Seconds you have played this life. It stops when you win. */ played: number; /** Paydays so far, and when the last one was. */ round: number; paid: number; /** Seconds it took to beat Dhanraj, or 0. */ won: number; /** Tapri, shop, café, company. */ stage: number;
  own: string[]; ride: string; pet: PetId | ''; wear: string; snacks: string[];
  tills: Record<string, number>; seen: number; rested: number; goal: number; stats: Record<Stat, number>; city: boolean;
  /* your life: all out of a hundred */ health: number; food: number; family: number;
  house: HouseId; owe: number; /** Dinners in the kitchen. */ ration: number; ate: boolean; wish: number; granted: boolean; tripRound: number;
  workers: Record<string, Worker>; manager: boolean;
  /** Dhanraj's number for your next turn, or 0. */ duel: number; wins: number; docup: boolean;
  /* your phone */ fans: number; paidFans: number; inbox: Msg[]; mailed: string[]; posts: Post[]; loans: { who: string; n: number; due: number; back: boolean }[]; nick: string;
  /** The world board: this life's key, whether the win was sent (0 not asked, 1 waiting for internet, 2 there, 3 refused), and its number there. */ run: string; post: 0 | 1 | 2 | 3; place: number;
  /** Story scenes you have seen. */ told: string[];
}
export const newState = (look = 0): State => ({
  look, money: 60, xp: 0, played: 0, round: 1, paid: 0, won: 0, stage: 0, own: ['feet', 'own', 'tray3', 'plain'], ride: 'feet', pet: '', wear: 'own', snacks: [], tills: {}, seen: 0, rested: 0, goal: 0, city: false,
  health: 90, food: 70, family: 50, house: 'rent', owe: 0, ration: 1, ate: false, wish: 0, granted: false, tripRound: 0, workers: {}, manager: false, duel: 0, wins: 0, docup: false, told: [], fans: 0, paidFans: 0, inbox: [], mailed: [], posts: [], loans: [], nick: '', run: '', post: 0, place: 0,
  stats: { cups: 0, rushes: 0, combo: 0, rush: 0, coins: 0, carts: 0, home: 0, gold: 0, dined: 0, stage: 0, rides: 0, pets: 0, clothes: 0, city: 0, ate: 0, hired: 0, house: 0, duels: 0, car: 0, trip: 0, docup: 0, menu: 0, dishes: 0, caught: 0, golu: 0 },
});

export const need = (level: number) => Math.round(9 * level ** 1.45);
export function levelOf(xp: number) { let l = 1, left = xp; while (left >= need(l)) left -= need(l++); return { level: l, into: left, of: need(l) }; }
const last = <T extends Thing>(s: State, list: T[]) => list.filter((t) => s.own.includes(t.id)).at(-1)!;
export const cupPrice = (s: State) => last(s, RECIPES).cup;
export const traySize = (s: State) => CUPS[TRAYS.indexOf(last(s, TRAYS))];
export const rideOf = (s: State) => RIDES.find((r) => r.id === s.ride)!;
export const speedOf = (s: State) => rideOf(s).speed;
export const houseOf = (s: State) => HOUSES.find((x) => x.id === s.house)!;
export const homeStars = (s: State) => DECOR.filter((d) => s.own.includes(d.id)).length;
export const lookOf = (s: State): Look => ({ ...LOOKS[s.look], ...CLOTHES.find((c) => c.id === s.wear)?.wear });
/** Famous people get better tips: up to a fifth more. */
export const fame = (s: State) => Math.min(0.2, Math.log10(1 + s.fans) * 0.035);
/** Your home makes you famous: every new thing adds to tips. A happy family adds, a sad one takes away. A dinner at home adds more for your next two turns, and so does pouring the way Jaggu showed you. */
export const tipsOf = (s: State) => 1 + homeStars(s) * 0.03 + (s.family - 50) * 0.003 + (s.rested > 0 ? 0.2 : 0) + (s.told.includes('swag') ? 0.15 : 0) + fame(s) + (s.pet === 'monkey' ? 0.25 : s.pet === 'goat' ? 0.12 : 0);

const LISTS: Record<Tab, Thing[]> = { Rides: RIDES, Chai: [...TRAYS, ...RECIPES, TING], Menu: DISHES, Pets: PETS, Clothes: CLOTHES, Home: DECOR, Snacks: SNACKS, Food: MEALS };
export const list = (t: Tab) => LISTS[t];
const STAT: Partial<Record<Tab, Stat>> = { Rides: 'rides', Pets: 'pets', Clothes: 'clothes', Home: 'home', Menu: 'menu' };
/** Trays and recipes come one after another, so you always see what is next. */
const ladder = (id: string) => [TRAYS, RECIPES, DISHES].find((l) => l.some((t) => t.id === id));
export function canBuy(s: State, t: Thing): '' | 'money' | 'level' | 'order' {
  const l = ladder(t.id), i = l?.findIndex((x) => x.id === t.id) ?? 0;
  if (l && i > 0 && !s.own.includes(l[i - 1].id)) return 'order';
  return levelOf(s.xp).level < (t.level ?? 1) ? 'level' : s.money < t.price ? 'money' : '';
}
export function buy(s: State, tab: Tab, id: string) {
  const t = LISTS[tab].find((x) => x.id === id)!; if (canBuy(s, t)) return false;
  if (tab === 'Food') { const m = t as Meal; if (s.food > 97 && !m.health) return false; s.money -= m.price; s.food = Math.min(100, s.food + m.food); s.health = Math.min(100, s.health + (m.health ?? 0)); s.stats.ate++; return true; }
  if (tab === 'Snacks') { if (s.snacks.includes(id)) return false; s.money -= t.price; s.snacks.push(id); return true; }
  if (s.own.includes(id)) return false;
  s.money -= t.price; s.own.push(id); const k = STAT[tab]; if (k) s.stats[k]++; if ((t as Ride).car) s.stats.car++; use(s, tab, id); return true;
}
export function use(s: State, tab: Tab, id: string) {
  if (!s.own.includes(id)) return;
  if (tab === 'Rides') s.ride = id; if (tab === 'Pets') s.pet = s.pet === id ? '' : (id as PetId); if (tab === 'Clothes') s.wear = id;
}
export function buySpot(s: State, id: string) {
  const p = SPOTS.find((x) => x.id === id)!; if (s.money < p.price || s.own.includes(id)) return false;
  s.money -= p.price; s.own.push(id); s.tills[id] = 0; s.stats.carts++; return true;
}
export const rateOf = (s: State, id: string) => Math.round(SPOTS.find((p) => p.id === id)!.rate * (s.workers[id]?.skill ?? 0));
/** Carts with a worker keep selling, also while the game is closed, until the till is full. */
export function sell(s: State, minutes: number) { for (const p of SPOTS) if (s.own.includes(p.id) && s.workers[p.id]) s.tills[p.id] = Math.min(p.rate * TILL, (s.tills[p.id] ?? 0) + rateOf(s, p.id) * Math.max(0, minutes)); }
export function empty(s: State, id: string) { const n = Math.floor(s.tills[id] ?? 0); s.tills[id] = 0; s.money += n; return n; }

export interface Goal { text: string; stat: Stat; n: number; prize: number }
export const GOALS: Goal[] = ([
  ['Open your tapri and serve', 'rushes', 1, 80], ['Eat something', 'ate', 1, 60], ['Buy running shoes', 'rides', 1, 100], ['Catch Tikona, the runaway samosa', 'caught', 1, 120], ['Please 5 people in a row', 'combo', 5, 150], ['Go home and eat with your family', 'dined', 1, 120],
  ['Buy a second cart, by the bazaar', 'carts', 1, 200], ['Hire someone to run your cart', 'hired', 1, 200], ['Put a snack on your menu', 'menu', 1, 200], ['Turn your tapri into a shop', 'stage', 1, 500], ['Beat Dhanraj in one turn', 'duels', 1, 500], ['Buy something for your home', 'home', 1, 300],
  ['Own 3 carts', 'carts', 3, 1000], ['Bring home a pet', 'pets', 1, 500], ['Buy your house from Dhanraj', 'house', 1, 1500], ['Please 8 people in a row', 'combo', 8, 1500], ['Turn your shop into a big café', 'stage', 2, 3000], ['Rent a tapri in the city', 'city', 1, 2000],
  ['Earn ₹2,500 in one turn', 'rush', 2500, 3000], ['Beat Dhanraj 3 times', 'duels', 3, 4000], ['Open your own company', 'stage', 3, 8000], ['Buy Dhanraj’s company', 'docup', 1, 50000],
  ['Buy a car', 'car', 1, 15000], ['Take your family out in the car', 'trip', 1, 15000], ['Move to a flat in the city', 'house', 2, 25000], ['Buy the whole top floor', 'house', 3, 60000], ['Fill your whole home', 'home', DECOR.length, 50000], ['Own every cart there is', 'carts', SPOTS.length, 100000],
] as [string, Stat, number, number][]).map(([text, stat, n, prize]) => ({ text, stat, n, prize }));
export const goalOf = (s: State): Goal | undefined => GOALS[s.goal];
export function claim(s: State) { const g = goalOf(s); if (!g || s.stats[g.stat] < g.n) return null; s.money += g.prize; s.goal++; return g; }

/** What this turn is like. Rolled fresh each time, so no two feel the same. */
export const MOODS = {
  sunny: { name: 'Clear skies.', about: 'A normal crowd.', tips: 1 },
  rain: { name: 'Rain!', about: 'Everybody wants chai. Tips are up by half.', tips: 1.5 },
  mela: { name: 'Mela night!', about: 'Fireworks, and generous people.', tips: 1.6 },
  goats: { name: 'Goat trouble!', about: 'More goats than usual. Tips are up too.', tips: 1.4 },
};
export type MoodId = keyof typeof MOODS;
export const rollMood = (s: State, r: number): MoodId => (s.stats.rushes < 1 ? 'sunny' : r < 0.46 ? 'sunny' : r < 0.68 ? 'rain' : r < 0.86 ? 'mela' : 'goats');
