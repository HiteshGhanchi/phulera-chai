import { clean } from '../game/board';
import { HERO, type State } from '../game/rules';

/** Talks to the world board (`server/board.ts`). With no server or no internet, the game goes on without it. */

export interface Row { id: number; name: string; secs: number; cups: number }
export interface World { top: Row[]; place: number }
type No = { error?: string };
/** Null means that nobody answered. */
async function ask<T>(path: string, body?: unknown): Promise<(T & No) | null> {
  try {
    const r = await fetch(new URL(`api/${path}`, document.baseURI), { signal: AbortSignal.timeout(9000), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    const j = (await r.json()) as (T & No) | null; return r.status >= 500 || r.status === 429 ? null : j;
  } catch { return null; }
}

let last: { at: number; me: number; board: World } | null = null;
export async function world(s: State): Promise<World | null> {
  if (last && last.me === s.place && Date.now() - last.at < 20000) return last.board;
  const b = await ask<World>(`board?me=${s.place}`); if (!Array.isArray(b?.top)) return null; last = { at: Date.now(), me: s.place, board: b }; return b;
}

/** Puts your win on the world board, or changes the name there. It says what went wrong, or nothing. */
export async function post(s: State): Promise<'' | 'later' | 'name' | 'no'> {
  const r = await ask<{ id: number }>('win', { run: s.run, name: clean(s.nick) || HERO, secs: s.won, cups: s.stats.cups });
  if (!r) { if (s.post !== 2) s.post = 1; return 'later'; } if (r.error === 'name') { if (s.post !== 2) s.post = 0; return 'name'; } if (!r.id) { if (s.post !== 2) s.post = 3; return 'no'; }
  s.post = 2; s.place = r.id; last = null; return '';
}

let next = 0;
/** Tells the server that a life has begun, so that it can check the time later. Sends a waiting win again. */
export async function keepUp(s: State, save: () => void) {
  const begin = !s.won && !s.run && s.played >= 60; if ((!begin && s.post !== 1) || Date.now() < next) return; next = Date.now() + 60000;
  if (s.post === 1) { await post(s); save(); return; } const r = await ask<{ run: string }>('start', {}); if (typeof r?.run === 'string') { s.run = r.run; save(); }
}
