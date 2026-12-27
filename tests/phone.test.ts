import { describe, expect, it } from 'vitest';
import * as B from '../src/game/board';
import * as R from '../src/game/rules';
import * as S from '../src/game/social';

describe('the leaderboard', () => {
  const w = (name: string, secs: number): B.Win => ({ name, secs, cups: 5, at: 1 });
  it('puts the fastest on top and keeps ten', () => { const l = B.sort(Array.from({ length: 14 }, (_, i) => w(`p${i}`, 9000 - i * 100))); expect(l.length).toBe(10); expect(l[0].name).toBe('p13'); expect(B.rank(l, 1)).toBe(1); expect(B.rank(l, 7750)).toBe(2); });
  it('survives a broken save', () => { for (const bad of [null, '', '{', '{}', '[1,null,{"name":3}]', '[{"name":"x","secs":-4,"cups":1,"at":1}]']) expect(B.read(bad)).toEqual([]); expect(B.read(JSON.stringify([w('Asha <b>', 60)]))[0].name).toBe('Asha b'); });
  it('writes time the way people read it', () => { expect(B.time(462)).toBe('7:42'); expect(B.time(11262)).toBe('3:07:42'); });
});
describe('the phone', () => {
  it('money you lend mostly comes back, but not always', () => {
    let back = 0, gone = 0; for (let i = 0; i < 300; i++) { const s = R.newState(); s.round = 5; s.money = 1000; s.inbox.push({ id: 1, who: 'imran', text: '', ask: 100 }); expect(S.answer(s, s.inbox[0], 0)).toBe(true); expect(s.money).toBe(900); expect(S.answersTo(s.inbox[0])).toEqual([]); s.round = 9; S.payMail(s, () => 0.9); if (s.money === 1040) back++; else if (s.money === 900) gone++; } expect(back + gone).toBe(300); expect(back / 300).toBeGreaterThan(0.6); expect(gone).toBeGreaterThan(40);
  });
  it('every message arrives once, and every answer works', () => {
    const s = R.newState(); s.money = 1e6; s.round = 9; s.stage = 3; s.fans = 900; s.city = s.docup = true; s.wins = 6; s.house = 'own'; s.told = ['taunt', 'war', 'crazy', 'swag']; Object.assign(s.stats, { rushes: 9, combo: 9, hired: 1, menu: 1, pets: 1, car: 1, golu: 1, caught: 1 }); let n = 0; for (let m = S.deliver(s); m.length; m = S.deliver(s)) { n++; const a = S.answersTo(m[0]); if (a.length) expect(S.answer(s, m[0], n % a.length)).toBe(true); } expect(n).toBe(S.MAIL.length);
  });
  it('followers bring gifts once each', () => { const s = R.newState(); s.fans = 600; let n = 0; while (S.gift(s)) n++; expect(n).toBe(2); expect(S.gift(s)).toBeNull(); });
});
