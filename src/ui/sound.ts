/** Every sound is made on the spot. Nothing to download, and silent until the first tap. */
let ctx: AudioContext | null = null;
export const sound = { on: true, music: true };
function tone(f: number, at: number, len: number, type: OscillatorType, vol: number, to = f) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
let hiss: AudioBuffer | null = null;
function noise() { if (!hiss) { hiss = ctx!.createBuffer(1, ctx!.sampleRate * 2, ctx!.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx!.createBufferSource(); s.buffer = hiss; s.loop = true; return s; }
/** A short breath of noise: paper, sugar, splashes. */
function puff(at: number, len: number, pitch: number, vol: number, to = pitch) {
  if (!ctx) return; const s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(pitch, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random()); s.stop(t + len);
}
const SFX = {
  blip: () => tone(520, 0, 0.035, 'square', 0.012), ok: () => { tone(620, 0, 0.06, 'square', 0.03); tone(930, 0.05, 0.08, 'square', 0.03); },
  good: () => { tone(660, 0, 0.09, 'triangle', 0.06); tone(990, 0.08, 0.18, 'triangle', 0.06); }, bad: () => { tone(330, 0, 0.18, 'square', 0.03, 240); tone(220, 0.16, 0.3, 'square', 0.03, 130); },
  door: () => tone(170, 0, 0.16, 'triangle', 0.09, 90), coin: () => { tone(1976, 0, 0.07, 'triangle', 0.05); tone(2637, 0.06, 0.3, 'triangle', 0.045); },
  ting: () => { tone(1318, 0, 0.5, 'sine', 0.09); tone(1976, 0.09, 0.7, 'sine', 0.07); }, buzz: () => { for (const t of [0, 0.16]) tone(150, t, 0.09, 'square', 0.035); }, fan: () => { tone(880, 0, 0.06, 'triangle', 0.04); tone(1175, 0.05, 0.12, 'triangle', 0.04); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, 'square', 0.032)), clink: () => { tone(1500, 0, 0.05, 'triangle', 0.05, 1200); tone(820, 0.012, 0.09, 'triangle', 0.05, 700); },
  paper: () => { for (let i = 0; i < 5; i++) puff(i * 0.035, 0.05, 2600 + i * 500, 0.09); }, sugar: () => { for (let i = 0; i < 4; i++) puff(i * 0.04, 0.06, 5200, 0.05); }, splash: () => puff(0, 0.42, 1700, 0.13, 500),
  horn: () => { for (const f of [392, 494]) { tone(f, 0, 0.16, 'sawtooth', 0.03); tone(f, 0.2, 0.3, 'sawtooth', 0.03); } }, crash: () => { puff(0, 0.3, 700, 0.3, 120); tone(120, 0, 0.2, 'square', 0.06, 50); }, eat: () => { for (let i = 0; i < 3; i++) puff(i * 0.13, 0.07, 1500, 0.14, 700); },
  boom: () => { tone(90, 0, 1.1, 'sawtooth', 0.09, 34); puff(0, 0.7, 300, 0.25, 70); }, page: () => puff(0, 0.22, 900, 0.12, 3200),
  fire: () => { tone(900, 0, 0.03, 'square', 0.03); puff(0.03, 0.3, 500, 0.1, 160); }, goat: () => { for (let i = 0; i < 5; i++) tone(440 - i * 12, i * 0.09, 0.09, 'sawtooth', 0.03, 380 - i * 12); }, bark: () => { tone(300, 0, 0.09, 'sawtooth', 0.05, 160); tone(300, 0.16, 0.1, 'sawtooth', 0.05, 150); },
};
export type Sfx = keyof typeof SFX;
export const sfx = (k: Sfx) => { if (sound.on && ctx) SFX[k](); };

/** Sounds that go on: pouring, the stove. Set to 0 to stop. */
const loops = new Map<string, { g: GainNode; v: number }>();
export function loop(k: 'pour' | 'stove' | 'engine' | 'rain', vol: number) {
  if (!ctx) return; let l = loops.get(k); if (!l) { if (!vol) return; const s = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = { pour: 1150, stove: 320, engine: 95, rain: 2600 }[k]; f.Q.value = k === 'pour' ? 2.4 : 0.6; g.gain.value = 0; s.connect(f).connect(g).connect(ctx.destination); s.start(); l = { g, v: 0 }; loops.set(k, l); }
  const v = sound.on ? vol : 0; if (v !== l.v) { l.v = v; l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
}

/** A quiet tune that never repeats exactly: a plucked string walking up and down one scale over a drone. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19]; let at = 4, bar = 0, timer = 0;
export const mood = { fast: false };
function play() {
  const step = mood.fast ? 0.17 : 0.27; if (ctx && sound.on && sound.music && !document.hidden) {
    const root = 220, note = (n: number, t: number, vol: number) => { const f = root * 2 ** (n / 12); tone(f, t, 0.75, 'triangle', vol); tone(f * 2.003, t, 0.3, 'sine', vol * 0.35); };
    if (bar % 2 === 0) { tone(root / 2, 0, step * 15, 'sine', 0.022); tone(root * 0.75, step * 4, step * 11, 'sine', 0.013); }
    for (let i = 0; i < 8; i++) { if (mood.fast && i % 2 === 0) puff(i * step, 0.05, i % 4 ? 3800 : 240, i % 4 ? 0.02 : 0.07); if (i !== 0 && Math.random() < (i % 2 ? 0.62 : 0.28)) continue; at = Math.max(0, Math.min(SCALE.length - 1, at + Math.round((Math.random() - 0.5) * 4))); if (i === 0 && bar % 4 === 0) at = 5; note(SCALE[at], i * step, 0.021); }
  }
  bar++; timer = window.setTimeout(play, step * 8000);
}
export const wake = () => { ctx ??= new AudioContext(); void ctx.resume(); if (!timer) play(); };
