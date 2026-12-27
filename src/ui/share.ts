import { clean, rank, read, sort, time, TOP, type Win } from '../game/board';
import { allowed } from '../../server/names';
import { HERO, lookOf, type State } from '../game/rules';
import { foodUrl } from '../gfx/food';
import { portrait } from '../gfx/sprites';
import { h } from './dom';
import { post, world } from './online';

/** The leaderboard and the picture you send when you win. */

const KEY = 'sitarapur-chai-board-1', NAME = 'phulera-chai-name';
export const wins = (): Win[] => { try { return read(localStorage.getItem(KEY)); } catch { return []; } };
const keep = (list: Win[]) => { try { localStorage.setItem(KEY, JSON.stringify(sort(list))); } catch { /* no saving here */ } };
/** Fastest on top. `now` is a life that is still being played. */
export const boardList = (now?: { name: string; secs: number }, mine?: number) => table(wins().map((w) => ({ ...w, id: w.at })), now, mine);
function table(list: { name: string; secs: number; id: number }[], now?: { name: string; secs: number }, mine?: number) {
  const at = now ? 1 + list.filter((w) => w.secs < now.secs).length : 0, row = (place: string, name: string, secs: number, c = '') => h('li', { class: c }, h('b', null, place), h('span', null, name), h('time', null, time(secs)));
  const rows = list.map((w, i) => row(String(i + 1), w.name || HERO, w.secs, w.id === mine ? 'me' : '')); if (now) rows.splice(at - 1, 0, row('…', `${now.name || HERO}, still playing`, now.secs, 'now')); return h('ol', { class: 'board' }, ...rows.slice(0, TOP + 1));
}

/** The board of everybody who plays. `now` sends your win at once, if you gave a name for it when this life began. */
export function worldBoard(s: State, save: () => void, now = false) {
  const list = h('div', null, h('p', { class: 'hint' }, 'Looking…')), foot = h('div', { class: 'foot' }), out = h('section', { class: 'world' }, h('h3', null, 'The whole world'), list, foot); let turn = 0;
  const hint = (t: string, bad = false) => h('p', { class: `hint ${bad ? 'bad' : ''}`, role: 'status' }, t);
  const show = async (bad = '') => {
    const me = ++turn, b = await world(s); if (me !== turn) return; const place = b?.place ?? 0;
    list.replaceChildren(b ? b.top.length || !s.won ? table(b.top, s.won ? undefined : { name: s.nick, secs: s.played }, s.place || undefined) : hint('Nobody is here yet. Be the first!') : hint('The world board needs internet. Your game is safe without it.'));
    foot.replaceChildren(...(bad ? [hint(bad, true)] : []), ...(!s.won ? [] : s.post === 2 ? (place ? [hint(place > 1000 ? 'You are on the board, below number 1,000.' : `You are number ${place} in the world.`)] : []) : s.post === 1 ? [hint('No internet just now. Your time will be sent when it is back.')] : s.post === 3 || !s.run ? [hint('This life could not be checked online, so it stays on this device. Your next one can go up.')]
      : [h('button', { class: 'btn gold', onclick: (e: MouseEvent) => { (e.currentTarget as HTMLButtonElement).disabled = true; void send(); } }, `Put me up as ${clean(s.nick) || HERO}`), hint('Everybody can see the name and the time. A nickname is best.')]));
  };
  const send = async () => { const r = await post(s); save(); await show(r === 'name' ? 'That name cannot go up. Try another one.' : ''); }; void (now && s.won && s.run && s.nick && !s.post ? send() : show());
  return { out, /** The name changed. */ renamed: () => { if (s.post === 2) void send(); else void show(); } };
}

const picture = (url: string) => new Promise<HTMLImageElement>((done, no) => { const i = new Image(512, 512); i.onload = () => done(i); i.onerror = no; i.src = url; });
/** The square picture people send to each other. */
export async function card(s: State, w: Win) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1080; const c = cv.getContext('2d')!, [me, cup] = await Promise.all([picture(portrait(lookOf(s), 'happy')), picture(foodUrl('plain'))]);
  const g = c.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#ff9d4a'); g.addColorStop(0.62, '#ffd98a'); g.addColorStop(1, '#f0a83c'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1080);
  c.save(); c.translate(300, 640); c.fillStyle = '#fff4d8'; c.globalAlpha = 0.45; for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-110, -1400); c.lineTo(110, -1400); c.fill(); } c.restore();
  c.drawImage(me, -60, 330, 760, 760); c.fillStyle = '#a3262a'; c.fillRect(0, 0, 1080, 150); c.fillStyle = '#3b2a1a'; c.fillRect(0, 150, 1080, 8);
  const text = (t: string, x: number, y: number, size: number, color: string, font = '"Jersey 15"', align: CanvasTextAlign = 'center', max = 420) => { c.font = `${font.includes('Mukta') ? 700 : 400} ${size}px ${font}, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(t, x, y, max); };
  text('PHULERA CHAI', 50, 106, 96, '#ffe3a3', undefined, 'left', 760); c.drawImage(cup, 925, 14, 120, 120);
  c.fillStyle = '#fff7e4'; c.strokeStyle = '#3b2a1a'; c.lineWidth = 8; c.beginPath(); c.roundRect(560, 250, 470, 520, 36); c.fill(); c.stroke(); text(w.name || HERO, 795, 340, 66, '#a3262a'); text('beat Dhanraj in', 795, 405, 44, '#6b5236', '"Mukta"'); text(time(w.secs), 795, 560, 170, '#2f6b4f'); text(`from one tapri, with ${w.cups.toLocaleString('en-IN')} cups`, 795, 660, 36, '#6b5236', '"Mukta"'); text('He left in his banyan.', 795, 720, 36, '#a3262a', '"Mukta"');
  c.fillStyle = '#3b2a1a'; c.fillRect(600, 850, 390, 110); text('Can you beat me?', 795, 926, 62, '#ffd98a', undefined, 'center', 360); return cv;
}
/** A new life begins with a name for the board. The last one used here is filled in already. */
export function nameBox(s: State, close: () => void) {
  const name = h('input', { class: 'field', type: 'text', maxLength: 14, value: localStorage.getItem(NAME) ?? '', placeholder: 'Your name', 'aria-label': 'Your name', autocomplete: 'off' }), wrong = h('p', { class: 'hint', role: 'status' }, 'Everybody can see it when you win. A nickname is best.');
  const go = (e: Event) => { e.preventDefault(); const n = clean(name.value); if (!n || !allowed(n)) { wrong.textContent = n ? 'That name cannot go on the board. Try another one.' : 'Type a name first.'; name.focus(); return; } s.nick = n; localStorage.setItem(NAME, n); close(); };
  requestAnimationFrame(() => name.focus()); return h('form', { class: 'box center naming', onsubmit: go }, h('h2', null, 'Who is playing?'), h('p', null, 'This name goes on the leaderboard when you win.'), name, wrong, h('button', { class: 'btn gold', type: 'submit' }, 'Start'));
}
/** You won. Your time goes on the board, and out to your friends. */
export function winBox(s: State, toast: (t: string) => void, save: () => void, close: () => void) {
  const list = wins(), w: Win = { name: clean(s.nick) || HERO, secs: s.won, cups: s.stats.cups, at: Date.now() }, at = rank(list, w.secs); keep([...list, w]);
  const shot = h('div', { class: 'card' }), mine = h('div', null, boardList(undefined, w.at)), name = h('input', { class: 'field', type: 'text', maxLength: 14, value: s.nick, placeholder: 'Your name on the board', 'aria-label': 'Your name on the board' }), everyone = worldBoard(s, save, true), url = location.origin + location.pathname, say = () => `Phulera Chai\nI beat Dhanraj in ${time(w.secs)}, starting with one tapri. He left in his banyan.\nBeat my time: ${url}`;
  let file: File | null = null, turn = 0, later = 0; const draw = async () => { const me = ++turn, cv = await card(s, w); if (me !== turn) return; shot.replaceChildren(cv); cv.toBlob((b) => { if (b && me === turn) file = new File([b], 'phulera-chai.png', { type: 'image/png' }); }); };
  name.addEventListener('input', () => { s.nick = clean(name.value); w.name = s.nick || HERO; keep([...list, w]); save(); mine.replaceChildren(boardList(undefined, w.at)); clearTimeout(later); later = window.setTimeout(() => { void draw(); everyone.renamed(); }, 700); }); void draw();
  const copy = async () => { try { await navigator.clipboard.writeText(say()); toast('Copied. Paste it to a friend'); } catch { const t = h('textarea', { class: 'field', rows: 4, readOnly: true, value: say() }); shot.replaceChildren(t); t.select(); toast('Copy the text in the box'); } };
  const send = async () => { const all: ShareData = { text: say(), ...(file && navigator.canShare?.({ files: [file] }) ? { files: [file] } : {}) }; try { await navigator.share(all); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };
  const store = () => { if (!file) return; const a = h('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  return h('div', { class: 'box center sharebox' }, h('h2', null, 'You won!'), h('div', { class: 'big' }, time(w.secs)), h('p', null, at === 1 ? (list.length ? 'The fastest time on this device!' : 'Your first win on this device.') : `Number ${at} on this device.`), name, everyone.out, h('h3', null, 'This device'), mine, shot, h('div', { class: 'two' }, 'share' in navigator ? h('button', { class: 'btn gold', onclick: () => void send() }, 'Send') : null, h('button', { class: `btn ${'share' in navigator ? '' : 'gold'}`, onclick: () => void copy() }, 'Copy text'), h('button', { class: 'btn', onclick: store }, 'Save picture')), h('button', { class: 'btn', onclick: close }, 'Keep playing'));
}
