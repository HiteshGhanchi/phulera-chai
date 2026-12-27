import { describe, expect, it } from 'vitest';
import { rng } from '../src/gfx/noise';
import * as R from '../src/game/rules';
import { Shift } from '../src/game/shift';
import { play } from './play';
import { EXTRA_BLOCKED, walkable } from '../src/world/map';

describe('a turn at the tapri', () => {
  it('rewards quick, careful hands', () => {
    const of = (pace: number, slip: number) => { const l = Array.from({ length: 40 }, (_, i) => play(R.newState(), i, pace, slip)); return { money: Math.round(l.reduce((a, x) => a + x.earned, 0) / 40), people: l.reduce((a, x) => a + x.served, 0) / 40, least: Math.min(...l.map((x) => x.served)) }; };
    const good = of(0.9, 0.02), new1 = of(1.8, 0.3); console.log('good', good, 'new', new1); 
    expect(good.money).toBeGreaterThan(new1.money * 1.3); expect(new1.least).toBeGreaterThan(1);
  });
  it('the box always adds up: money in, money out', () => {
    for (let i = 0; i < 60; i++) { const s = R.newState(); s.xp = i * 9; const sh = play(s, i, 1, 0.1), start = 6 + 12 + 25 + 60 + 80 + 100 + 100, sum = [...sh.box, ...sh.hand].reduce((a, c) => a + c.v, 0); expect(sum).toBe(start + sh.sales - sh.wrong); }
  });
  it('tea needs all three, then a watchful eye', () => {
    const s = new Shift(R.newState(), { mood: 'sunny', rand: rng(1), time: 999 }); expect(s.add('leaf')).toBe(false); s.add('water'); expect(s.down()).toBe(null); s.add('leaf'); s.add('milk'); expect(s.down()).toBe('weak');
    s.wash(); s.add('water'); s.add('leaf'); s.add('milk'); const seen: string[] = []; for (let i = 0; i < 200; i++) for (const e of s.update(0.1)) seen.push(e.k); expect(seen).toContain('boil'); expect(seen).toContain('foam'); expect(s.pot.cups).toBe(4);
    const c = s.cup()!; while (s.pour(c, 0.05) !== 'spill'); expect(c.level).toBeGreaterThan(1);
  });
});
describe('buying', () => {
  it('never goes below zero, and nothing is sold twice', () => { const s = R.newState(); s.money = 5000; for (let n = 0; n < 5; n++) for (const t of ['Rides', 'Chai', 'Menu', 'Pets', 'Clothes', 'Home', 'Snacks'] as R.Tab[]) for (const x of R.list(t)) { R.buy(s, t, x.id); expect(s.money).toBeGreaterThanOrEqual(0); } expect(new Set(s.own).size).toBe(s.own.length); });
  it('tills fill up and stop', () => { const s = R.newState(); s.money = 5000; R.buySpot(s, 'bazaar'); R.sell(s, 10); expect(R.empty(s, 'bazaar')).toBe(0); s.workers.bazaar = { name: 'Asha', face: 0, skill: 1, wage: 60 }; const rate = R.SPOTS[0].rate; R.sell(s, 10); expect(R.empty(s, 'bazaar')).toBe(rate * 10); R.sell(s, 99999); expect(R.empty(s, 'bazaar')).toBe(rate * R.TILL); });
  it('carts stand on free ground, and furniture never overlaps', () => {
    for (const p of R.SPOTS) if (p.region === 'town') for (const dx of [0, 1]) expect(walkable(p.at[0] + dx, p.at[1], true), p.id).toBe(true);
    for (const dx of [0, 1]) expect(EXTRA_BLOCKED.has(`${R.BASES.town.at[0] + dx},17`)).toBe(true);
    const used = new Set<string>(); for (const d of R.DECOR) for (const [, x, y] of d.put) { expect(used.has(`${x},${y}`)).toBe(false); used.add(`${x},${y}`); }
  });
});
