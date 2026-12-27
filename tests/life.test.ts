import { describe, expect, it } from 'vitest';
import { rng } from '../src/gfx/noise';
import * as L from '../src/game/life';
import * as R from '../src/game/rules';
import * as S from '../src/game/social';
import { STORY } from '../src/game/story';
import { play } from './play';

describe('a life', () => {
  it('ends if you never eat, but you get time to notice', () => { const s = R.newState(); let min = 0; while (!L.dead(s) && min < 60) { L.live(s, 0.5); min += 0.5; } expect(min).toBeGreaterThan(6); expect(min).toBeLessThan(15); });
  it('eating at home fills you, and lifts tips for two turns', () => { const s = R.newState(); s.food = 10; const was = R.tipsOf(s); expect(L.dinner(s)).toBe(true); expect(s.food).toBe(75); expect(R.tipsOf(s)).toBeGreaterThan(was + 0.15); expect(L.dinner(s)).toBe(false); });
  it('rent, wages and an empty kitchen all count', () => {
    const s = R.newState(); s.money = 30; s.ration = 0; L.payday(s, () => 0.9); expect(s.money).toBe(0); expect(s.owe).toBe(10); expect(s.family).toBeLessThan(50); s.money = 5000; R.buySpot(s, 'bazaar'); const [cheap, , best] = L.hands(s, 'bazaar'); expect(best.skill).toBeGreaterThan(cheap.skill); expect(best.wage).toBeGreaterThan(cheap.wage);
    L.hire(s, 'bazaar', best); s.money = 0; L.payday(s, () => 0.9); expect(s.workers.bazaar).toBeUndefined();
  });
  it('the samosa pays, the panda heals, and a roast hurts Dhanraj', () => { const s = R.newState(), was = L.cafePrice(s); s.health = 50; expect(L.grab(s)).toBeGreaterThan(0); expect(s.stats.caught).toBe(1); L.bamboo(s); expect(s.health).toBe(62); s.told.push('roast'); expect(L.cafePrice(s)).toBeLessThan(was); });
  it('beating Dhanraj makes his price fall', () => { const s = R.newState(), was = L.cafePrice(s); s.duel = 200; expect(L.settleDuel(s, 250)!.won).toBe(true); expect(L.cafePrice(s)).toBeLessThan(was); s.duel = 200; s.money = 10; L.settleDuel(s, 100); expect(s.money).toBeGreaterThanOrEqual(0); });
});
describe('winning', () => {
  it('goes tapri, shop, café, company, and only then his company', () => {
    const s = R.newState(); s.money = 1e8; s.played = 5000.4; expect(R.grow(s)).toBeNull(); expect(L.buyCafe(s)).toBe(false); let near = L.close(s);
    for (const p of R.SPOTS) R.buySpot(s, p.id); for (const x of R.STAGES.slice(1)) { expect(L.buyCafe(s)).toBe(false); expect(R.grow(s)!.id).toBe(x.id); expect(L.close(s)).toBeGreaterThan(near); near = L.close(s); }
    expect(R.grow(s)).toBeNull(); expect(L.buyCafe(s)).toBe(true); expect(s.won).toBe(5000); expect(L.close(s)).toBe(1); expect(L.buyCafe(s)).toBe(false);
  });
  it('no line of the story talks about days', () => { for (const f of Object.values(STORY).flat()) expect(f.text).not.toMatch(/\b(today|tomorrow|day \d|every morning)\b/i); });
});
describe('the long game', () => {
  it('starts with nothing, never starves a careful player, and can be won in one to two hours', () => {
    const report: string[] = [];
    for (const [who, pace, slip] of [['good', 0.9, 0.03], ['normal', 1.4, 0.12]] as const) {
      const s = R.newState(), rand = rng(9), log: string[] = [], got = (n: string) => { log.push(`${Math.round(s.played / 60)}m ${n}`); since = 0; }; let since = 0, longest = 0, when = '', low = 100;
      const pass = (min: number) => { s.played += min * 60; since += min; L.live(s, min); R.sell(s, min); for (const p of R.SPOTS) if (s.own.includes(p.id)) R.empty(s, p.id); if (s.played - s.paid >= L.PAYDAY) L.payday(s, rand); low = Math.min(low, s.health); };
      const wants = () => [...(['Chai', 'Menu', 'Rides'] as R.Tab[]).flatMap((t) => R.list(t).filter((x) => !s.own.includes(x.id) && (t !== 'Rides' || x.price < 3000)).map((x) => ({ t, ...x }))), ...R.SPOTS.filter((p) => !s.own.includes(p.id)).map((p) => ({ t: 'spot' as const, ...p }))].sort((a, b) => a.price - b.price);
      for (let i = 0; i < 700 && !s.docup; i++) {
        const sh = play(s, i, pace, slip, 1 + R.stageOf(s).pay + (s.city ? R.BASES.city.pay - 1 : 0)); sh.finish(); L.settleDuel(s, sh.earned); pass(1.85); if (i === 2 || i % 5 === 4) L.grab(s); if (i === 4) S.crazy(s); if (s.stage && !s.told.includes('swag')) s.told.push('swag'); if (L.close(s) > 0.75 && !s.told.includes('roast')) s.told.push('roast'); if (s.stats.carts >= 3 && !s.told.includes('war')) s.told.push('war');
        if (s.ration < 3) L.buyRation(s); if (s.food < 55) { if (s.ration > 0) L.dinner(s); else if (!R.buy(s, 'Food', 'thali')) R.buy(s, 'Food', 'samosa'); } if (s.health < 40) L.treat(s); expect(L.dead(s), `${who} died`).toBe(false); expect(s.money).toBeGreaterThanOrEqual(0); pass(1.05);
        while (R.claim(s)); const goal = R.goalOf(s); if (goal && (goal.stat === 'home' || goal.stat === 'pets')) { const tab = goal.stat === 'home' ? 'Home' : 'Pets', x = R.list(tab).find((y) => !s.own.includes(y.id)); if (x && s.money > x.price * 2) R.buy(s, tab, x.id); } if (goal?.stat === 'house' && L.nextHouse(s) && s.money > L.nextHouse(s)!.price * 1.3) L.buyHouse(s); if (!s.city && R.levelOf(s.xp).level >= R.CITY.level && s.money > R.CITY.price * 2) { s.city = true; s.stats.city = 1; s.money -= R.CITY.price; got('CITY'); }
        for (const p of R.SPOTS) if (s.own.includes(p.id) && !s.workers[p.id]) L.hire(s, p.id, L.hands(s, p.id)[1]); if (L.buyCafe(s)) { got('WON'); break; } const g = R.grow(s); if (g) got(g.name.toUpperCase());
        const spare = Object.values(s.workers).reduce((a, w) => a + w.wage, 0) + 80; for (const x of wants()) { if (s.money < x.price + spare || (s.stage === 3 && x.price > 20000)) break; if (x.t === 'spot' && x.region === 'city' && !s.city) continue; if (x.t === 'spot' ? R.buySpot(s, x.id) : R.buy(s, x.t, x.id)) got(x.name); } if (since > longest) { longest = since; when = `after ${log.at(-1)}`; }
      }
      report.push(`${who}: won at ${(s.won / 3600).toFixed(2)} h, level ${R.levelOf(s.xp).level}, goals ${s.goal}, duels ${s.wins}, lowest health ${low.toFixed(0)}, longest wait ${longest.toFixed(0)} min ${when}\n  ${log.join(' | ')}`);
      console.log(report.at(-1)); expect(s.docup).toBe(true); expect(s.won).toBeGreaterThan(45 * 60); expect(s.won).toBeLessThan(1.8 * 3600); expect(longest).toBeLessThan(16); expect(low).toBeGreaterThan(25);
    }
  }, 60000);
});
