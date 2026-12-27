import type { Quality } from '../gfx/pipeline';
import { U } from '../gfx/shaders';
import type { World } from '../world/world';
import { h } from './dom';
import { sound } from './sound';

const KEY = 'sitarapur-chai-prefs-1';
export const prefs = { instant: false, big: false, sound: true, music: true, chunk: false, quality: (matchMedia('(pointer: coarse)').matches ? 'low' : 'mid') as Quality };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* use the defaults */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* fine */ } };
export function applyPrefs(world: World) {
  sound.on = prefs.sound; sound.music = prefs.music; document.documentElement.style.setProperty('--size', prefs.big ? '1.2' : '1');
  world.pipe.chunk = prefs.chunk ? 3 : 1; world.pipe.resize();
}

/** Every visual technique has a switch, so you can see exactly what each one adds. */
export function openLook(world: World, close: () => void, more: HTMLElement[] = []) {
  const row = (name: string, about: string, input: HTMLElement) => h('label', null, h('span', null, name, h('small', null, about)), input);
  const flip = (name: string, about: string, get: () => boolean, set: (v: boolean) => void) => row(name, about, h('input', { type: 'checkbox', checked: get(), onchange: (e: Event) => set((e.target as HTMLInputElement).checked) }));
  const u = (k: keyof typeof U) => [() => (U[k].value as number) > 0.5, (v: boolean) => { (U[k] as { value: number }).value = v ? 1 : 0; world.applyTime(); }] as const;
  const hour = h('input', { type: 'range', min: '4', max: '23', step: '0.1', value: String(world.hour), 'aria-label': 'Time of day', oninput: () => { world.setHour(Number(hour.value), true); } });
  return h('div', { class: 'box settings' }, h('h2', null, 'Look and settings'),
    h('div', { class: 'rows' },
      flip('Large text', '', () => prefs.big, (v) => { prefs.big = v; keep(); applyPrefs(world); }), flip('Show text at once', 'No typing effect', () => prefs.instant, (v) => { prefs.instant = v; keep(); }), flip('Sound', '', () => prefs.sound, (v) => { prefs.sound = v; keep(); applyPrefs(world); }), flip('Music', '', () => prefs.music, (v) => { prefs.music = v; keep(); applyPrefs(world); }),
      row('Picture quality', 'Takes effect after a reload', h('select', { class: 'field', style: 'width:auto;font-size:16px', onchange: (e: Event) => { prefs.quality = (e.target as HTMLSelectElement).value as Quality; keep(); } }, ...(['low', 'mid', 'high'] as const).map((q) => h('option', { value: q, selected: prefs.quality === q }, { low: 'Low (phones)', mid: 'Medium', high: 'High' }[q])))),
      flip('Chunky pixels', 'Old handheld look', () => prefs.chunk, (v) => { prefs.chunk = v; keep(); applyPrefs(world); }),
      row('Time of day', 'Air scattering colours the light. After dark the canal glows', hour)),
    h('h2', { style: 'font-size:22px' }, 'What each effect adds'),
    h('div', { class: 'rows' },
      flip('Texture splatting', 'Grass, earth, stone and mud mix by height', ...u('uSplat')), flip('Tile colour variation', 'No two squares are quite the same', ...u('uVariation')), flip('Surface detail', 'Bumps and shine on the ground', ...u('uPBR')),
      flip('Interior mapping', 'Rooms behind the windows', ...u('uInterior')), flip('Projected decals', 'Posters, stains, rangoli, tyre marks', () => world.region.decals.visible, (v) => { world.region.decals.visible = v; }),
      flip('Soft shadows', '', () => world.shadows, (v) => { world.shadows = v; }), flip('Planar reflection', 'The canal mirrors the town', ...u('uReflect')), flip('Caustics', 'Moving light on the canal bed', ...u('uCaustics')),
      flip('Atmospheric scattering', 'Haze that takes its colour from the sun', ...u('uScatter')), flip('Bioluminescence', 'Night water, mushrooms, fireflies', ...u('uBio')), flip('Miniature blur', '', ...u('uTilt')), flip('Glow', 'Bright things spill light', () => world.pipe.bloom.enabled, (v) => { world.pipe.bloom.enabled = v; })),
    ...more, h('button', { class: 'btn gold', onclick: close }, 'Done'));
}
