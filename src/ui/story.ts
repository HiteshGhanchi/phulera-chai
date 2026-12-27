import { CAST } from '../game/cast';
import { HERO, lookOf, type State } from '../game/rules';
import { STORY, type Frame, type SceneId } from '../game/story';
import { draw, type Art } from './anime';
import { h, wait } from './dom';
import { prefs } from './look';
import { loop, sfx } from './sound';

/** Shows one scene, picture by picture. Tap or press Enter for the next line. */
export async function playScene(stage: HTMLElement, s: State, id: SceneId) {
  const art = h('div', { class: 'art' }), who = h('div', { class: 'who' }), words = h('div', { class: 'words' }), more = h('span', { class: 'more' }, '▼'), skip = h('button', { class: 'btn small skip' }, 'Skip');
  const text = h('div', { class: 'box line', role: 'status' }, who, words, more), n = h('div', { class: 'story' }, h('div', { class: 'frame' }, art), text, skip); stage.append(n); let stop = false, shown: Art | null = null;
  skip.addEventListener('click', (e) => { e.stopPropagation(); stop = true; n.dispatchEvent(new Event('go')); });
  for (const f of STORY[id] as Frame[]) {
    if (stop) break;
    if (f.art !== shown) { const p = h('div', { class: `pic-in a-${f.art}` }); p.innerHTML = draw(f.art, lookOf(s)); art.append(p); if (['split', 'war', 'duel', 'showdown', 'nervous', 'run', 'crazy', 'roast'].includes(f.art)) { sfx('boom'); n.classList.remove('quake'); void n.offsetWidth; n.classList.add('quake'); } else sfx('page'); loop('rain', f.art === 'rain' ? 0.06 : 0); shown = f.art; const old = [...art.children].slice(0, -1); setTimeout(() => old.forEach((o) => o.remove()), 700); }
    who.textContent = f.who ? (f.who === 'you' ? HERO : CAST[f.who].name) : ''; who.hidden = !f.who; text.classList.toggle('told', !f.who); more.hidden = true; let full = prefs.instant, i = 0;
    const type = async () => { while (!full && i < f.text.length) { words.textContent = f.text.slice(0, ++i); if (i % 3 === 0) sfx('blip'); await wait(',.?!'.includes(f.text[i - 1]) ? 110 : 24); } words.textContent = f.text; full = true; more.hidden = false; }; void type();
    await new Promise<void>((done) => {
      const end = () => { full = true; removeEventListener('keydown', key, true); n.removeEventListener('click', tap); n.removeEventListener('go', end); done(); }, tap = () => { if (!full) full = true; else end(); };
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { stop = true; end(); return; } if (!['Enter', ' ', 'z'].includes(e.key) || e.target === skip) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) tap(); };
      addEventListener('keydown', key, true); n.addEventListener('click', tap); n.addEventListener('go', end);
    });
  }
  loop('rain', 0); n.classList.add('out'); await wait(420); n.remove();
}
/** One still picture, for the end of a life. */
export const still = (art: Art, s: State) => { const p = h('div', { class: 'art' }, h('div', { class: 'pic-in' })); p.firstElementChild!.innerHTML = draw(art, lookOf(s)); return p; };
