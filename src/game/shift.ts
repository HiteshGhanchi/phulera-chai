import { cupPrice, DISHES, levelOf, MOODS, tipsOf, traySize, type MoodId, type State } from './rules';

/** One turn at the tapri, without any picture: tea on the fire, cups on the tray, snacks on the shelf, people in the line, money in the till. */

export const COINS = [1, 2, 5], NOTES = [10, 20, 50, 100, 200];
export interface Cash { id: number; v: number }
export interface Cup { id: number; /** 0 to 1. The line is at 0.7. */ level: number; sugar: number; tea: Tea }
export type Tea = 'good' | 'weak';
export interface Guest { id: number; face: number; /** Spoons of sugar in each glass they want. */ want: number[]; /** Snacks they are still waiting for. */ eat: string[]; heat: number; life: number; gold: boolean; stage: 'coming' | 'order' | 'pay' | 'leaving'; care: number; bill: number; gave: Cash[]; due: number; slips: number }
export type Event = { k: 'come' | 'gone' | 'paid'; g: Guest } | { k: 'spill' } | { k: 'foam' } | { k: 'boil' } | { k: 'lost' } | { k: 'goat' } | { k: 'stolen' } | { k: 'coin'; n: number } | { k: 'ting'; n: number } | { k: 'end' };

export const POT = 8, FULL = 0.62, OVER = 1.04, PATIENCE = 26;
export const times = (combo: number) => Math.min(3, 1 + Math.max(0, combo - 1) * 0.12);
/** Can this pile make this amount exactly? Gives one way to do it. */
export function make(pile: Cash[], sum: number): Cash[] | null {
  const best = new Map<number, Cash[]>([[0, []]]);
  for (const c of [...pile].sort((a, b) => b.v - a.v)) for (const [s, used] of [...best]) { const n = s + c.v; if (n <= sum && !best.has(n)) best.set(n, [...used, c]); }
  return best.get(sum) ?? null;
}

export class Shift {
  left: number; readonly length: number; readonly price: number; combo = 0; best = 0; sales = 0; tips = 0; wrong = 0; cups = 0; golds = 0; served = 0; missed = 0; plates = 0;
  pot = { water: false, leaf: false, milk: false, heat: 0, foam: 0, low: false, cups: 0, tea: 'good' as Tea, boiled: false };
  tray: Cup[] = []; line: Guest[] = []; box: Cash[] = []; /** What you are about to hand back. */ hand: Cash[] = [];
  /** A goat's head over the counter: seconds until it takes a cup, or 0. */ goat = 0;
  /** The snacks you sell. */ readonly menu: string[]; private pay: number; private side: () => number; private later: Event[] = [];
  readonly size: number; private ids = 0; private next = 1.5; private goatIn: number; private egg = 0; private tipUp: number; private level: number; private snacks: string[]; over = false; private seen = 0;

  constructor(private s: State, private o: { mood: MoodId; rand: () => number; pay?: number; time?: number; faces?: number }) {
    this.side = o.rand; this.pay = o.pay ?? 1; this.menu = DISHES.filter((d) => s.own.includes(d.id)).map((d) => d.id); this.snacks = [...s.snacks]; const m = MOODS[o.mood]; this.left = (o.time ?? 100) + (this.snacks.includes('lassi') ? 20 : 0); this.length = this.left;
    this.price = Math.round(cupPrice(s) * (o.pay ?? 1)); this.size = traySize(s); this.level = levelOf(s.xp).level; this.tipUp = tipsOf(s) * m.tips * (this.snacks.includes('laddoo') ? 1.33 : 1);
    for (const [v, n] of [[1, 6], [2, 6], [5, 5], [10, 6], [20, 4], [50, 2], [100, 1]]) for (let i = 0; i < n; i++) this.box.push(this.cash(v));
    this.goatIn = s.pet === 'goat' || s.pet === 'dog' || this.level < 2 ? Infinity : o.mood === 'goats' ? 14 : 45;
  }
  private cash(v: number): Cash { return { id: ++this.ids, v }; }
  /** A box on the shelf that takes phone money. */ get ting() { return this.s.own.includes('ting'); }
  dishPrice(id: string) { return Math.round(DISHES.find((d) => d.id === id)!.sell * this.pay); }
  get front(): Guest | undefined { return this.line[0]; }
  private guest(): Guest {
    const r = this.o.rand, gold = this.s.stats.rushes > 0 && r() < 0.08, most = Math.min(this.size, this.level < 2 ? 2 : this.level < 6 ? 3 : 4), n = this.seen < 1 ? 1 : 1 + Math.floor(r() * most), first = this.s.stats.rushes === 0 && this.seen < 1; this.seen++;
    const want = Array.from({ length: n }, () => { const x = r(); return first ? 1 : x < 0.6 ? 1 : x < 0.82 ? 0 : 2; }).sort();
    const eat: string[] = []; if (this.menu.length && r() < 0.5) for (let i = r() < 0.3 ? 2 : 1; i > 0; i--) eat.push(this.menu[Math.floor(r() ** 0.7 * this.menu.length)]);
    return { id: ++this.ids, face: Math.floor(r() * (this.o.faces ?? 1)), want, eat, heat: 1, life: (PATIENCE + n * 8 + eat.length * 4) * (this.s.pet === 'cat' ? 1.25 : 1) * (this.s.stats.rushes === 0 ? 1.8 : 1), gold, stage: 'order', care: 1, bill: n * this.price + eat.reduce((a, d) => a + this.dishPrice(d), 0), gave: [], due: 0, slips: 0 };
  }
  update(dt: number): Event[] {
    const out: Event[] = this.later.splice(0), p = this.pot; if (this.over) return out;
    // After closing time you may finish the person who is paying.
    if ((this.left -= dt) <= 0) { this.left = 0; if (this.front?.stage !== 'pay') { this.over = true; return [{ k: 'end' }]; } }
    if (p.water && !p.cups) {
      const full = p.leaf && p.milk;
      if (!p.low) { p.heat = Math.min(full ? 1 : 0.6, p.heat + dt / (this.snacks.includes('jalebi') ? 3 : 5.5)); if (full && p.heat >= 1) { if (!p.boiled) { p.boiled = true; out.push({ k: 'boil' }); } if ((p.foam += dt / 3.2) >= 1) { this.fill(POT / 2, 'good'); out.push({ k: 'foam' }); } } }
    }
    if ((this.next -= dt) <= 0 && this.line.length < Math.min(4, 2 + Math.floor(this.level / 3)) && this.left > 6) { this.next = 3 + this.o.rand() * 5; const g = this.guest(); this.line.push(g); out.push({ k: 'come', g }); }
    for (const g of [...this.line]) if (g.stage === 'order' && (g.heat -= dt / g.life * (g === this.front ? 1 : 0.35)) <= 0) { this.leave(g); this.missed++; if (this.combo) out.push({ k: 'lost' }); this.combo = 0; out.push({ k: 'gone', g }); }
    if (this.s.pet === 'hen' && (this.egg += dt) > 9) { this.egg = 0; const n = Math.max(2, Math.round(this.price * 0.3)); this.tips += n; out.push({ k: 'coin', n }); }
    if (this.goat > 0) { if ((this.goat -= dt) <= 0) { this.goat = 0; if (this.tray.length) { this.tray.shift(); out.push({ k: 'stolen' }); } } }
    else if ((this.goatIn -= dt) <= 0 && this.tray.length) { this.goatIn = 22 + this.side() * 25; this.goat = 3.2; out.push({ k: 'goat' }); }
    return out;
  }
  shoo() { const was = this.goat > 0; this.goat = 0; return was; }
  private leave(g: Guest) { const i = this.line.indexOf(g); if (i >= 0) this.line.splice(i, 1); g.stage = 'leaving'; this.next = Math.min(this.next, 1.5); }

  /* ---------- tea ---------- */
  add(k: 'water' | 'leaf' | 'milk') { const p = this.pot; if (p.cups || p[k] || (k !== 'water' && !p.water)) return false; p[k] = true; if (k === 'milk') p.heat = Math.min(p.heat, 0.45); return true; }
  private fill(n: number, tea: Tea) { Object.assign(this.pot, { cups: n, tea, low: true, foam: 0 }); }
  /** Turns the fire down. Too soon and the tea is weak. */
  down(): Tea | null { const p = this.pot; if (!p.water || !p.leaf || !p.milk || p.cups) return null; const tea: Tea = p.heat >= 1 ? 'good' : 'weak'; this.fill(POT, tea); return tea; }
  wash() { Object.assign(this.pot, { water: false, leaf: false, milk: false, heat: 0, foam: 0, low: false, cups: 0, boiled: false }); }
  cup(): Cup | null { if (this.tray.length >= this.size) return null; const c: Cup = { id: ++this.ids, level: 0, sugar: 0, tea: 'good' }; this.tray.push(c); return c; }
  /** Tea runs for this long into a cup, or onto the counter if `c` is null. Returns how full the cup is, or 'spill'. */
  pour(c: Cup | null, dt: number): number | 'spill' | 'dry' {
    const p = this.pot; if (p.cups <= 0) return 'dry'; const n = Math.min(p.cups * FULL * 1.15, dt * 0.62); p.cups -= n / (FULL * 1.15); const dry = p.cups < 0.12; if (dry) this.wash();
    if (!c) return 'spill'; if (c.level < 0.05) c.tea = p.tea; c.level += n; if (c.level > OVER) { c.level = OVER; return 'spill'; } return c.level;
  }
  sugar(c: Cup) { if (c.sugar < 3) c.sugar++; return c.sugar; }
  drop(c: Cup) { this.tray.splice(this.tray.indexOf(c), 1); }

  /* ---------- people and money ---------- */
  give(c: Cup): 'empty' | 'full' | 'good' | 'sugar' | 'low' | 'weak' | null {
    const g = this.front; if (!g || g.stage !== 'order') return null; if (!g.want.length) return 'full'; if (c.level < 0.3) return 'empty';
    const i = g.want.indexOf(c.sugar), why = i < 0 ? 'sugar' : c.level < FULL ? 'low' : c.tea === 'weak' ? 'weak' : 'good';
    g.want.splice(Math.max(0, i), 1); this.drop(c); this.cups++; if (why !== 'good') g.care *= 0.55; g.heat = Math.min(1, g.heat + 0.1);
    this.ready(g); return why;
  }
  /** Hands over one snack from the shelf. */
  dish(id: string): 'good' | 'no' | null {
    const g = this.front; if (!g || g.stage !== 'order') return null; const i = g.eat.indexOf(id); if (i < 0) return 'no';
    g.eat.splice(i, 1); this.plates++; g.heat = Math.min(1, g.heat + 0.08); this.ready(g); return 'good';
  }
  private ready(g: Guest) { if (g.want.length || g.eat.length) return; if (this.ting && this.side() < 0.4) { this.settle(g, 0); this.later.push({ k: 'ting', n: g.bill }); } else this.bill(g); }
  private bill(g: Guest) {
    g.stage = 'pay'; const r = this.side, exact = make([...COINS, ...NOTES].flatMap((v) => Array.from({ length: 5 }, (_, i) => ({ id: i, v }))), g.bill)!;
    // Mostly a note that is too big. Sometimes two notes, sometimes the exact money.
    const big = NOTES.filter((v) => v > g.bill), tens: number[] = []; let left = Math.ceil(g.bill / 10) * 10; for (const v of [...NOTES].reverse()) while (left >= v) { tens.push(v); left -= v; }
    const x = r(); let pay = this.s.stats.rushes === 0 && this.served === 0 ? [Math.ceil(g.bill / 10) * 10] : x < 0.2 || !big.length ? exact.map((c) => c.v) : x < 0.62 ? [big[0]] : x < 0.75 && big[1] ? [big[1]] : tens;
    if (pay.some((v) => !NOTES.includes(v) && !COINS.includes(v))) pay = tens;
    let due = pay.reduce((a, b) => a + b, 0) - g.bill; if (due > 0 && !make(this.box, due)) { pay = exact.map((c) => c.v); due = 0; }
    g.gave = pay.map((v) => this.cash(v)); g.due = due;
  }
  /** Sweeps what they gave into your till. They still wait for their change. */
  take() { const g = this.front; if (!g || g.stage !== 'pay' || !g.gave.length) return false; this.box.push(...g.gave.splice(0)); if (!g.due) this.settle(g, 0); return true; }
  pick(c: Cash) { const i = this.box.indexOf(c); if (i >= 0) { this.box.splice(i, 1); this.hand.push(c); return true; } const j = this.hand.indexOf(c); if (j < 0) return false; this.hand.splice(j, 1); this.box.push(c); return true; }
  /** Hands over the change. Less than zero: they are still owed that much. */
  change(): number | null {
    const g = this.front; if (!g || g.stage !== 'pay' || g.gave.length) return null; const diff = this.hand.reduce((a, c) => a + c.v, 0) - g.due;
    if (diff < 0) { g.slips++; g.care *= 0.7; return diff; }
    this.hand = []; this.wrong += diff; this.settle(g, diff); return diff;
  }
  /** 0 to 1: how much of the turn has gone. */
  get gone() { return Math.max(0, Math.min(1, 1 - this.left / this.length)); }
  lastTip = 0;
  private settle(g: Guest, extra: number) {
    const clean = g.care > 0.99 && !g.slips; this.combo = clean ? this.combo + 1 : Math.max(0, Math.floor(this.combo / 2)); this.best = Math.max(this.best, this.combo); this.sales += g.bill; this.served++; if (g.gold) { this.golds++; this.left += 8; }
    this.lastTip = Math.round(g.bill * (g.gold ? 5 : 1) * (0.25 + 0.75 * g.heat) * g.care * this.tipUp * times(this.combo)); if (extra) this.lastTip = 0; this.tips += this.lastTip; this.leave(g);
  }
  get earned() { return this.sales + this.tips - this.wrong; }
  /** Puts the result into your save. */
  finish() {
    const s = this.s, t = s.stats, was = levelOf(s.xp).level, record = this.earned > t.rush && t.rushes > 0; s.money += this.earned; s.xp += this.cups + this.plates + this.golds * 3;
    t.cups += this.cups; t.rushes++; t.combo = Math.max(t.combo, this.best); t.rush = Math.max(t.rush, this.earned); t.dishes += this.plates; t.gold += this.golds; s.snacks = []; s.rested = Math.max(0, s.rested - 1);
    const level = levelOf(s.xp).level, gift = level > was ? level * 60 : 0; s.money += gift; return { record, level: level > was ? level : 0, gift };
  }
}
