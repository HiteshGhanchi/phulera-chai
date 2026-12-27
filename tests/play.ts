import { expect } from 'vitest';
import { rng } from '../src/gfx/noise';
import * as R from '../src/game/rules';
import { FULL, make, Shift } from '../src/game/shift';

/** Plays one turn like a person: every action costs time. `slip` is how often it gets something wrong. */
export function play(s: R.State, seed: number, pace = 1, slip = 0.06, pay = 1) {
  const rand = rng(seed), sh = new Shift(s, { mood: R.rollMood(s, rand()), rand, pay }); let busy = 0, seen = 0;
  while (!sh.over) {
    for (const e of sh.update(0.1)) if (e.k === 'goat' && rand() > 0.3) sh.shoo();
    expect(sh.tray.length).toBeLessThanOrEqual(sh.size); expect(sh.pot.cups).toBeLessThanOrEqual(8);
    if ((busy -= 0.1) > 0) continue; const act = (t: number) => { busy = t * pace; }, p = sh.pot, g = sh.front;
    if (p.boiled && !p.cups) { if (sh.down()) act(0.5); continue; }
    if (!p.cups && !p.water) { sh.add('water'); act(0.8); continue; } if (!p.cups && !p.leaf) { sh.add('leaf'); act(0.8); continue; } if (!p.cups && !p.milk) { sh.add('milk'); act(0.8); continue; }
    if (!g) continue; if (g.id !== seen) { seen = g.id; act(1); continue; }
    if (g.stage === 'order') {
      if (g.eat.length) { expect(sh.dish(g.eat[0])).toBe('good'); act(0.7); continue; }
      const c = sh.tray.find((x) => x.level < FULL) ?? sh.tray.find((x) => !g.want.includes(x.sugar) && x.sugar < Math.max(...g.want));
      const good = sh.tray.find((x) => x.level >= FULL && g.want.includes(x.sugar));
      if (good) { sh.give(good); act(0.8); } else if (c && c.level < FULL) { if (!p.cups) continue; for (let i = 0; i < 40 && c.level < 0.72 && typeof sh.pour(c, 0.05) === 'number'; i++); act(1.9); } else if (c) { sh.sugar(c); act(1.1); }
      else if (!sh.cup()) { sh.drop(sh.tray[0]); act(1); } else act(0.6);
    } else if (g.gave.length) { sh.take(); act(0.7); }
    else { const way = make(sh.box, g.due)!; expect(way).toBeTruthy(); if (rand() < slip) way.pop(); way.forEach((c) => sh.pick(c)); act(0.8 + way.length * 1.1); if ((sh.change() ?? 0) < 0) { const more = make(sh.box, g.due - sh.hand.reduce((a, c) => a + c.v, 0))!; more.forEach((c) => sh.pick(c)); expect(sh.change()).toBe(0); act(2); } }
  }
  return sh;
}
