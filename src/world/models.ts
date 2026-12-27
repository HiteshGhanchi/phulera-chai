import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cartUrl from '../assets/cart.glb?url';
import thingsUrl from '../assets/things.glb?url';

/** Sculpted in Blender by design/tapri.py. */
export type Part = 'cart' | 'counter' | 'awning';
export type Thing = 'cup' | 'pot' | 'stove' | 'tray' | 'sugar' | 'leaves' | 'spoon' | 'milk' | 'water' | 'bucket' | 'cashbox' | 'note0' | 'note1' | 'note2' | 'coin' | 'jar';
const load = async (url: string) => {
  const g = await new GLTFLoader().loadAsync(url), out = new Map<string, THREE.Mesh>();
  g.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; const m = o.material as THREE.MeshStandardMaterial; for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 4; out.set(o.name, o); } });
  return out;
};
let cart: ReturnType<typeof load> | null = null, things: ReturnType<typeof load> | null = null;
export async function loadCart() { const m = await (cart ??= load(cartUrl)); return (p: Part) => m.get(p)!.clone(); }
export async function loadThings() { const m = await (things ??= load(thingsUrl)); return (t: Thing) => m.get(t)!.clone(); }

/** Height of the counter's top above the ground. */
export const TOP = 0.848;
/** A whole cart with a pot on it, for the streets. */
export async function streetCart() {
  const [c, t] = await Promise.all([loadCart(), loadThings()]), g = new THREE.Group(); g.add(c('cart'), c('counter'), c('awning'));
  const put = (n: Thing, x: number, y: number, z: number, turn = 0) => { const m = t(n); m.position.set(x, TOP + y, z); m.rotation.y = turn; g.add(m); };
  put('stove', -0.06, 0, 0); put('pot', -0.06, 0.152, 0, 0.5); put('tray', -0.62, 0, 0.1); put('milk', 0.4, 0, -0.2); for (let i = 0; i < 4; i++) put('cup', -0.76 + (i % 2) * 0.16, 0.006, 0.04 + Math.floor(i / 2) * 0.14, i); put('cashbox', 0.68, 0, 0.12);
  return g;
}
