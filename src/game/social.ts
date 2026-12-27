import { cupPrice, DISHES, levelOf, MEALS, type Meal, type Msg, type State } from './rules';

/** Your phone: messages, people who want to borrow money, and followers. Nothing here touches the screen. */

const keep = (n: number) => Math.max(0, Math.min(100, n));
interface Answer { text: string; back: string; family?: number; fans?: number; money?: number }
interface Mail { key: string; who: string; when: (s: State) => boolean; text: string; answers?: Answer[] }
/** Each of these arrives once in a life. Change the words here. */
export const MAIL: Mail[] = [
  { key: 'first', who: 'amma', when: (s) => s.stats.rushes >= 1, text: 'Narendra, how was it? Did people pay?', answers: [{ text: 'Some of them', back: 'Some is more than none. Come home and eat.', family: 4 }, { text: 'I am busy, Amma', back: 'Busy. Fine. The food is also busy, getting cold.', family: -3 }] },
  { key: 'imran', who: 'imran', when: (s) => s.stats.rushes >= 2, text: 'Bro I put your tapri on Chaifeed. You have followers now. Don’t be weird about it.' },
  { key: 'guddi', who: 'guddi', when: (s) => s.round >= 2, text: 'bhaiya can you bring something sweet. it is for school. for a school project', answers: [{ text: 'Sure, a project', back: 'THANK YOU. the project is called my stomach', family: 6, money: -20 }, { text: 'Eat a banana', back: 'you have changed', family: -2 }] },
  { key: 'taunt', who: 'dhanraj', when: (s) => s.told.includes('taunt'), text: 'I drove past your little cart. Cute. I have sold the café’s old sign, by the way. For scrap.', answers: [{ text: 'Keep the receipt', back: 'What receipt?', fans: 15 }, { text: 'Say nothing', back: 'Good. Silence suits you.' }] },
  { key: 'crazy', who: 'pappu', when: (s) => s.told.includes('crazy') && s.stats.rushes >= 5, text: 'Bhai! I told my whole show about your chai. All eleven of them. CRAZY!', answers: [{ text: 'Come again, crazy man', back: 'I never left. I am outside. Look up. Other side.', fans: 40 }, { text: 'Tell a better joke', back: 'My career. That is the joke. Crazy.', fans: 20 }] },
  { key: 'forward', who: 'amma', when: (s) => s.round >= 3, text: 'FORWARDED MANY TIMES: Good morning!! Drink warm water facing north and your phone will never hang. Send to 11 people.', answers: [{ text: 'Amma, this is fake', back: 'The phone has not hung since. Explain THAT.', family: 4 }, { text: 'Sent to 11 people', back: 'Good boy. Now face north.', family: 6 }] },
  { key: 'golu', who: 'imran', when: (s) => s.stats.golu >= 1, text: 'Bro is there a PANDA in our town?? In a LUNGI?? I took a photo and he was gone. Only bamboo. I kept the bamboo.' },
  { key: 'tikona', who: 'clerk', when: (s) => s.stats.caught >= 1, text: 'If you see a samosa with shoes, he is mine. He ran out of the oil at 4 o’clock. He has my shoes.', answers: [{ text: 'Never seen him', back: 'He wears size 2. I also wear size 2. Don’t ask.' }, { text: 'Let him be free', back: 'You are right. Fly, little triangle.', fans: 25 }] },
  { key: 'swag', who: 'jaggu', when: (s) => s.told.includes('swag'), text: 'I saw you pour. Not bad. 6 out of 10. The other 4 are hair.' },
  { key: 'combo', who: 'masterji', when: (s) => s.stats.combo >= 6, text: 'Six happy customers in a row. In my day that was called a festival.' },
  { key: 'worker', who: 'baba', when: (s) => s.stats.hired >= 1, text: 'You are a boss now? Then boss, pay people on time. That is the whole secret.' },
  { key: 'menu', who: 'girl', when: (s) => s.stats.menu >= 1, text: 'my friends say your snacks are better than the canteen. my friends eat chalk though' },
  { key: 'famous', who: 'imran', when: (s) => s.fans >= 500, text: 'BRO. 500 followers. A man asked me if I know you. I said I invented you.', answers: [{ text: 'You did, a little', back: 'I am crying at the canteen. People are looking.', fans: 40 }, { text: 'Tell him to buy chai', back: 'Always selling. I respect it.', fans: 15 }] },
  { key: 'war', who: 'dhanraj', when: (s) => s.told.includes('war'), text: 'Sell me the carts, Narendra. All of them. I will give you a job and a chair. The chair has wheels.', answers: [{ text: 'My carts have wheels too', back: 'You will regret this. I am typing this angrily.', fans: 60 }, { text: 'No', back: 'One word? ONE WORD?', fans: 30 }] },
  { key: 'pet', who: 'guddi', when: (s) => s.stats.pets >= 1, text: 'the animal slept on my bed. i slept on the floor. best night of my life' },
  { key: 'city', who: 'amma', when: (s) => s.city, text: 'You are back in the city. Drink water. Don’t sign anything.', answers: [{ text: 'I read everything twice now', back: 'Good. Read it three times.', family: 6 }, { text: 'Not even an autograph?', back: 'Not even that. Fine, one.', family: 4, fans: 20 }] },
  { key: 'house', who: 'baba', when: (s) => s.house !== 'rent', text: 'I fixed the door. It is our door, so I fixed it properly.' },
  { key: 'car', who: 'imran', when: (s) => s.stats.car >= 1, text: 'YOU BOUGHT A CAR. I am outside. I have always been outside. Drive.' },
  { key: 'win5', who: 'dhanraj', when: (s) => s.wins >= 5, text: 'Five times you got lucky. My own driver bought your chai. I saw the cup.', answers: [{ text: 'He asked for extra sugar', back: 'He is fired. He is not fired. Was it good?', fans: 80 }, { text: 'Next one is on me', back: 'I don’t want your chai. What time do you open?', fans: 50 }] },
  { key: 'shop', who: 'baba', when: (s) => s.stage >= 1, text: 'I sat in your shop for one hour. Four walls. I checked all four.' },
  { key: 'company', who: 'masterji', when: (s) => s.stage >= 3, text: 'A company, Narendra. I told everyone I taught you maths. I taught you history. Say nothing.' },
  { key: 'poor', who: 'dhanraj', when: (s) => s.docup, text: 'Narendra ji. Sir. It is cold. Can I have one pair of trousers? Any size.', answers: [{ text: 'Read the small print', back: 'I deserve that. It is still cold.', fans: 200 }, { text: 'Come, drink chai first', back: 'Two sugars. I am crying again. Good crying.', fans: 200, family: 5 }] },
  { key: 'docup', who: 'amma', when: (s) => s.docup, text: 'I stood outside Do Cup for ten minutes. Then I went in and washed the cups. Some things are nobody else’s job.' },
];
const BORROWERS: [string, string][] = [
  ['imran', 'Bro, my cycle chain broke and also my heart. Can you lend me ₹N?'], ['farmer', 'Narendra ji, the goat ate the seed money. ₹N, till the harvest?'], ['cyber', 'The parrot insulted a customer and I had to refund him. ₹N, just for a while?'],
  ['rocky', 'Big order of jackets coming. I need ₹N to pay the truck. You know me.'], ['cond', 'The bus needs a tyre. The government needs a year. Can you lend ₹N?'], ['pillai', 'My pension is late again. ₹N? I will remember it, even if I forget it.'],
];
let ids = Date.now() % 1e9;
const post = (s: State, who: string, text: string, more: Partial<Msg> = {}) => { const m: Msg = { id: ++ids, who, text, ...more }; s.inbox.push(m); while (s.inbox.length > 80) s.inbox.shift(); return m; };
export const unread = (s: State) => s.inbox.filter((m) => !m.me && !m.seen).length;

/** Delivers whatever is due. At most one of the written messages at a time, so they never come as a pile. */
export function deliver(s: State): Msg[] { const m = MAIL.find((x) => !s.mailed.includes(x.key) && x.when(s)); if (!m) return []; s.mailed.push(m.key); return [post(s, m.who, m.text, m.answers ? { key: m.key } : {})]; }
/** On payday: money comes back, or an excuse does. And somebody new may ask. */
export function payMail(s: State, r: () => number = Math.random): Msg[] {
  const out: Msg[] = [];
  for (const l of s.loans.filter((x) => x.due <= s.round)) { s.loans.splice(s.loans.indexOf(l), 1); if (l.back) { const n = Math.round(l.n * 1.4); s.money += n; out.push(post(s, l.who, `Here is your money, and a bit on top: ₹${n.toLocaleString('en-IN')}. I don’t forget.`)); } else out.push(post(s, l.who, ['About the money. You will laugh. I don’t have it.', 'New phone, who is this?', 'I can’t pay you back. But I named a goat after you.'][Math.floor(r() * 3)])); }
  if (s.round >= 3 && s.money >= 200 && !s.loans.length && !s.inbox.some((m) => m.ask) && r() < 0.45) { const [who, text] = BORROWERS[Math.floor(r() * BORROWERS.length)], n = Math.max(50, Math.round((s.money * (0.05 + r() * 0.07)) / 10) * 10); out.push(post(s, who, text.replace('N', n.toLocaleString('en-IN')), { ask: n })); }
  return out;
}
export const answersTo = (m: Msg): Answer[] => (m.ask ? [{ text: `Lend ₹${m.ask.toLocaleString('en-IN')}`, back: '' }, { text: 'Not now', back: '' }] : MAIL.find((x) => x.key === m.key)?.answers ?? []);
/** You may get it back with something on top. You may not. Nobody can tell which. */
export function answer(s: State, m: Msg, i: number, r: () => number = Math.random) {
  const a = answersTo(m)[i]; if (!a) return false;
  if (m.ask) { if (i === 0) { if (s.money < m.ask) return false; s.money -= m.ask; s.loans.push({ who: m.who, n: m.ask, due: s.round + 1 + Math.floor(r() * 3), back: r() < 0.7 }); } post(s, m.who, a.text, { me: true }); post(s, m.who, i ? 'I understand. I will ask the goat.' : 'You are a good man, Narendra. You will have it back soon.', { seen: true }); }
  else { post(s, m.who, a.text, { me: true }); post(s, m.who, a.back, { seen: true }); s.family = keep(s.family + (a.family ?? 0)); s.fans += a.fans ?? 0; s.money = Math.max(0, s.money + (a.money ?? 0)); }
  delete m.ask; delete m.key; return true;
}

/* ---------- followers ---------- */

const GIFTS: [number, number][] = [[100, 150], [500, 800], [1000, 2000], [2500, 5000], [5000, 10000], [10000, 20000], [50000, 60000]];
export const nextGift = (s: State) => GIFTS[s.paidFans];
const SAID = ['Best chai in town. I said what I said.', 'He remembered my sugar. HE REMEMBERED MY SUGAR.', 'Came for one cup. It is now evening.', 'The clay cup alone is worth it.', 'My husband also makes chai. I have not told him about this place.', 'Ten out of ten. Goat was rude though.', 'I moved here for work. I stay for this.', 'POV: you came for one chai and now you know the goat’s whole family.', 'Boss: where are you? Me: network problem. Also me: third cup.', 'Rate my chai? 10/10. Rate my life? Bring more chai.', 'A panda cut the line in front of me. Nobody said anything. I also said nothing.', 'My bank balance: 12 rupees. This chai: 12 rupees. It is a sign.'];
const PEOPLE = ['pappu', 'jaggu', 'girl', 'masterji', 'imran', 'woman1', 'shanta', 'farmer', 'cond', 'clerk'];
/** After a turn: how many people heard about you. */
export function cheer(s: State, t: { served: number; best: number; missed: number }, r: () => number = Math.random) {
  const n = Math.max(0, Math.round((t.served * 1.6 + t.best * t.best * 0.35 - t.missed) * (1 + Math.min(6, levelOf(s.xp).level / 4)))); s.fans += n;
  const dish = DISHES.filter((d) => s.own.includes(d.id)).at(-1), text = t.best >= 8 ? `${t.best} perfect orders in a row. I stood there and watched. Did not even buy anything.` : t.missed > 3 ? 'The queue is long. Bring a book.' : dish && r() < 0.4 ? `Do not sleep on the ${dish.name.toLowerCase()}.` : SAID[Math.floor(r() * SAID.length)];
  if (t.served) { s.posts.unshift({ who: PEOPLE[Math.floor(r() * PEOPLE.length)], text, likes: Math.round(s.fans * (0.05 + r() * 0.2)) + 2 }); s.posts.length = Math.min(s.posts.length, 14); }
  return n;
}
/** A tea company pays you when enough people follow you. */
export function gift(s: State) { const g = nextGift(s); if (!g || s.fans < g[0]) return null; s.paidFans++; s.money += g[1]; return { fans: g[0], money: g[1] }; }

/* ---------- food to your door ---------- */

export const delivery = (m: Meal) => Math.ceil(m.price * 1.3);
export function order(s: State, id: string) { const m = MEALS.find((x) => x.id === id)!, n = delivery(m); if (s.money < n || (s.food > 97 && !m.health)) return false; s.money -= n; s.food = keep(s.food + m.food); s.health = keep(s.health + (m.health ?? 0)); s.stats.ate++; return true; }

/* ---------- the comedian ---------- */

/** Pappu Punchline buys twenty cups and tells everybody. */
export function crazy(s: State) { const n = cupPrice(s) * 20; s.money += n; s.fans += 250; return n; }
