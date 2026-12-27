import './ui/style.css';
import { lookOf } from './game/rules';
import type { Quality } from './gfx/pipeline';
import { h } from './ui/dom';
import { Game, load } from './ui/game';
import { applyPrefs, prefs } from './ui/look';
import { chartAll, ready } from './world/regions';
import { World } from './world/world';

const app = document.getElementById('app')!, canvas = h('canvas', { id: 'game', 'aria-label': 'The town of Phulera' }), stage = h('div', { id: 'stage' }, canvas);
const loading = h('div', { class: 'over black' }, h('div', null, h('h1', null, 'Phulera Chai'), h('p', null, 'Painting the town…')));
app.replaceChildren(stage); stage.append(loading);

async function start() {
  // Signs are painted with these fonts, so they have to be ready first.
  await Promise.all(['700 16px "Mukta"', '400 16px "Mukta"', '400 16px "Jersey 15"'].map((f) => document.fonts.load(f, 'Aबक')));
  await new Promise((r) => setTimeout(r, 30));
  const q = new URLSearchParams(location.search).get('q') as Quality | null;
  const state = load(), world = new World(canvas, q ?? prefs.quality, lookOf(state));
  chartAll(world);
  new ResizeObserver(() => { if (stage.clientWidth && stage.clientHeight) world.pipe.resize(stage.clientWidth, stage.clientHeight); }).observe(stage);
  world.pipe.resize(stage.clientWidth, stage.clientHeight); applyPrefs(world);
  const game = new Game(world, app, stage, state);
  if (import.meta.env.DEV) Object.assign(window, { world, game, ready });
  let last = performance.now();
  const loop = (t: number) => { const ms = t - last; last = t; if (!document.hidden) world.adapt(ms); const dt = Math.min(0.05, ms / 1000); game.update(dt); world.update(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  loading.remove();
}
start().catch((e) => { console.error(e); loading.replaceChildren(h('div', null, h('h1', null, 'Phulera Chai'), h('p', null, 'This browser could not draw the town. Please try a recent Chrome, Edge, Firefox or Safari.'))); });
