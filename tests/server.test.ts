import { beforeEach, describe, expect, it } from 'vitest';
import { localDb } from '../server/local.js';
import { allowed } from '../server/names';
import { answer, FASTEST, type Env, type Row } from '../server/board';

const T = 1_800_000_000; let env: Env;
beforeEach(() => { env = { DB: localDb(':memory:') as Env['DB'] }; });
const call = async (path: string, body?: unknown, now = T, type = 'application/json') => { const r = await answer(new Request(`http://x/api/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env, now); return { status: r.status, ...(await r.json()) as { error?: string; run: string; id: number; place: number; top: Row[] } }; };
const life = async (name: string, secs: number, wait = secs, cups = 200) => { const { run } = await call('start', {}); return { ...await call('win', { run, name, secs, cups }, T + wait), run }; };

describe('the world board', () => {
  it('starts empty, then puts the fastest on top', async () => {
    expect((await call('board')).top).toEqual([]); await life('Asha', 5000); const r = await life('Ravi', 4360); await life('Meena', 6000);
    const b = await call(`board?me=${r.id}`); expect(b.top.map((x) => x.name)).toEqual(['Ravi', 'Asha', 'Meena']); expect(b.place).toBe(1); expect(b.top[0]).toEqual({ id: r.id, name: 'Ravi', secs: 4360, cups: 200 });
  });
  it('shows ten, but knows your place below that', async () => { for (let i = 0; i < 12; i++) await life(`P${i}`, 4000 + i); const l = await life('Late', 9000); expect(l.place).toBe(13); const b = await call(`board?me=${l.id}`); expect(b.top.length).toBe(10); expect(b.place).toBe(13); });
  it('never shows the secret key of a life', async () => { const r = await life('Ravi', 4360); expect(JSON.stringify(await call('board'))).not.toContain(r.run); });
  it('refuses a time that could not have happened', async () => {
    expect((await life('Cheat', FASTEST - 1, 9000)).error).toBe('time'); expect((await life('Cheat', 5000, 60)).error).toBe('time');
    for (const secs of ['5000', -5, 1e99, 4000.5, null]) { const { run } = await call('start', {}); expect((await call('win', { run, name: 'Cheat', secs, cups: 9 }, T + 9000)).error).toBe('time'); }
    for (const cups of [0, 99999]) expect((await life('Cheat', 5000, 5000, cups)).error).toBe('time'); expect((await call('board')).top).toEqual([]);
  });
  it('refuses a life it never saw', async () => { for (const run of [undefined, 7, '', crypto.randomUUID(), "' OR 1=1 --"]) expect((await call('win', { run, name: 'X', secs: 5000, cups: 9 })).error).toBe('run'); });
  it('counts a win once. After that only the name can change', async () => {
    const r = await life('Ravi', 5000); const again = await call('win', { run: r.run, name: 'Ravi K', secs: 2000, cups: 1 }, T + 9000); expect(again.id).toBe(r.id);
    const { top } = await call('board'); expect(top.length).toBe(1); expect(top[0]).toMatchObject({ name: 'Ravi K', secs: 5000, cups: 200 });
  });
  it('hides a row you took off', async () => { const r = await life('Rude', 5000); await env.DB.prepare('UPDATE runs SET hidden = 1 WHERE id = ?').bind(r.id).run(); const b = await call(`board?me=${r.id}`); expect(b.top).toEqual([]); expect(b.place).toBe(0); });
  it('refuses broken, huge and foreign messages', async () => {
    expect((await call('win', '{oops')).status).toBe(400); expect((await call('win', 'null')).status).toBe(400); expect((await call('win', 'x'.repeat(2000))).status).toBe(413); expect((await call('start', {}, T, 'text/plain')).status).toBe(415); expect((await call('nothing')).status).toBe(404); expect((await call('start')).status).toBe(404);
  });
  it('slows down one noisy visitor, and says so when the database is away', async () => { env.LIMIT = { limit: async () => ({ success: false }) }; expect((await call('start', {})).status).toBe(429); env = { DB: { prepare() { throw new Error('away'); } } }; expect((await call('board')).status).toBe(503); });
  it('cleans names, and keeps rude ones off', async () => {
    await life('<b>Asha</b>', 5000); expect((await call('board')).top[0].name).toBe('bAshab'); expect((await life('F u c k', 5000)).error).toBe('name'); expect((await life('  ', 5000)).error).toBe('name');
    for (const n of ['Narendra', 'Gandhi', 'Nazia', 'Chutney Raja', 'Peacock', 'नरेंद्र', 'Mohammad', 'Shital', 'Ashit', 'Harshit', 'Akshita']) expect([n, allowed(n)]).toEqual([n, true]); for (const n of ['sh1t', 'chuuutiya', 'M C', 'gandu 99']) expect([n, allowed(n)]).toEqual([n, false]);
  });
});
