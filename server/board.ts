/** The world leaderboard. It keeps a name, a time and a cup count, and nothing else about anybody. */
import { clean, TOP } from '../src/game/board.ts';
import { allowed } from './names.ts';

interface Query { bind(...v: (string | number)[]): Query; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> }
export interface Env {
  DB: { prepare(sql: string): Query };
  /** Stops one visitor from sending too much. */ LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** The game's own files. */ ASSETS?: { fetch(r: Request): Promise<Response> };
}
export interface Row { id: number; name: string; secs: number; cups: number }

/** Nobody can win faster than this, in seconds. The quickest test player needs almost an hour. */
export const FASTEST = 1800;
/** The clock may run this much ahead of ours, because a life is announced a minute after it begins. */
const SLACK = 300;
/** We stop counting places here, so that a long board stays cheap to read. */
export const DEEP = 1000;
const SHOWN = 'secs IS NOT NULL AND hidden = 0';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const no = (error: string, status = 400) => json({ error }, status);
const whole = (n: unknown): n is number => Number.isSafeInteger(n);

async function place(env: Env, secs: number, at: number) {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM runs WHERE ${SHOWN} AND (secs < ? OR (secs = ? AND at < ?)) LIMIT ${DEEP})`).bind(secs, secs, at).first<{ n: number }>();
  return 1 + (r?.n ?? 0);
}

async function board(env: Env, me: number) {
  const top = await env.DB.prepare(`SELECT id, name, secs, cups FROM runs WHERE ${SHOWN} ORDER BY secs, at LIMIT ${TOP}`).all<Row>();
  const mine = me > 0 ? await env.DB.prepare(`SELECT secs, at FROM runs WHERE id = ? AND ${SHOWN}`).bind(me).first<{ secs: number; at: number }>() : null;
  return json({ top: top.results, place: mine ? await place(env, mine.secs, mine.at) : 0 });
}

async function start(env: Env, now: number) {
  const run = crypto.randomUUID(); await env.DB.prepare('INSERT INTO runs (key, started) VALUES (?, ?)').bind(run, now).run(); return json({ run });
}

async function win(env: Env, now: number, b: Record<string, unknown>) {
  const { run, secs, cups } = b, name = typeof b.name === 'string' ? clean(b.name) : '';
  if (typeof run !== 'string' || run.length !== 36) return no('run'); if (!name || !allowed(name)) return no('name');
  const row = await env.DB.prepare('SELECT id, started, secs, at FROM runs WHERE key = ?').bind(run).first<{ id: number; started: number; secs: number | null; at: number }>();
  if (!row) return no('run');
  // A life can win once. After that only the name can change, so sending the same win twice is safe.
  if (row.secs !== null) { await env.DB.prepare('UPDATE runs SET name = ? WHERE id = ?').bind(name, row.id).run(); return json({ id: row.id, place: await place(env, row.secs, row.at) }); }
  if (!whole(secs) || !whole(cups) || secs < FASTEST || secs > now - row.started + SLACK || cups < 1 || cups > secs) return no('time');
  await env.DB.prepare('UPDATE runs SET name = ?, secs = ?, cups = ?, at = ? WHERE id = ? AND secs IS NULL').bind(name, secs, cups, now, row.id).run();
  return json({ id: row.id, place: await place(env, secs, now) });
}

export async function answer(req: Request, env: Env, now = Math.floor(Date.now() / 1000)): Promise<Response> {
  const url = new URL(req.url); if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : no('path', 404);
  try {
    if (req.method === 'GET' && url.pathname === '/api/board') return await board(env, Number.parseInt(url.searchParams.get('me') ?? '', 10) || 0);
    if (req.method !== 'POST' || !['/api/start', '/api/win'].includes(url.pathname)) return no('path', 404);
    // Another website cannot send this type without asking first, and we never say yes.
    if (!req.headers.get('content-type')?.startsWith('application/json')) return no('type', 415);
    if (Number(req.headers.get('content-length')) > 1000) return no('size', 413);
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'nobody' })).success) return no('slow', 429);
    if (url.pathname === '/api/start') return await start(env, now);
    const text = await req.text(); if (text.length > 1000) return no('size', 413);
    let b: unknown; try { b = JSON.parse(text); } catch { return no('body'); }
    return b && typeof b === 'object' ? await win(env, now, b as Record<string, unknown>) : no('body');
  } catch (e) { console.error(e); return no('busy', 503); }
}
