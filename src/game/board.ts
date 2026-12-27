/** The leaderboard: who beat Dhanraj fastest. The game and the server both use these rules. */

export interface Win { name: string; secs: number; cups: number; at: number }
export const TOP = 10;
export const clean = (name: string) => name.replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/ +/g, ' ').trim().slice(0, 14);
/** 3:07:42, or 7:42 while it is still short. */
export const time = (secs: number) => { const t = Math.floor(secs), two = (n: number) => String(n).padStart(2, '0'), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return h ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`; };
/** Fastest first. */
export const sort = (list: Win[]) => [...list].sort((a, b) => a.secs - b.secs || a.at - b.at).slice(0, TOP);
/** Where this time would stand, from 1. */
export const rank = (list: Win[], secs: number) => 1 + list.filter((w) => w.secs < secs).length;
/** Reads a saved list. Anything odd in it is dropped. */
export function read(text: string | null): Win[] {
  try { const l: unknown = JSON.parse(text ?? '[]'); return Array.isArray(l) ? sort(l.filter((w): w is Win => !!w && typeof w.name === 'string' && [w.secs, w.cups, w.at].every(Number.isFinite) && w.secs > 0).map((w) => ({ name: clean(w.name), secs: w.secs, cups: w.cups, at: w.at }))) : []; } catch { return []; }
}
