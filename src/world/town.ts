import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, canvasTexture, pbr, PX } from '../gfx/bake';
import { fbm, hash, rng } from '../gfx/noise';
import { bark, wall } from '../gfx/paint';
import { QUALITY, type Quality } from '../gfx/pipeline';
import { U } from '../gfx/shaders';
import { Kit } from './kit';
import { BANYAN, EXTRA_BLOCKED, footHeight, groundHeight, H, MARGIN, PLACES, splat, tile, W, walkable, waterDistance, type Place } from './map';
import { FONT, Scape, type Draw, type Spot } from './scape';

/** Phulera, the home town. */
export class Town extends Scape {
  fireflies!: THREE.Points;

  constructor(quality: Quality) {
    super('town', 'Phulera', { w: W, h: H, margin: MARGIN, height: groundHeight, splat: () => [0, 0, 0, 0] }, PLACES);
    const q = QUALITY[quality], map = splat(8), high = new Uint16Array(map.w * map.h), w = W + MARGIN * 2, h = H + MARGIN * 2;
    for (let j = 0; j < map.h; j++) for (let i = 0; i < map.w; i++) high[j * map.w + i] = THREE.DataUtils.toHalfFloat(groundHeight((i + 0.5) / 8 - MARGIN, (j + 0.5) / 8 - MARGIN));
    this.info = this.mapTextures(map.data, high, map.w, map.h, MARGIN, w, h);
    this.blocks(q.ground, 8, 6, w, h, MARGIN);
    this.waterSurface([[23.3, -MARGIN, 26.7, H + MARGIN], [27.4, 19.4, 32.6, 24.6]], q.reflect, q.every);
    PLACES.forEach((p) => this.building(p));
    this.bridge();
    this.trees(quality);
    this.grass(quality === 'low' ? 700 : 2600, (x, z) => { const t = tile(Math.floor(x), Math.floor(z)); return (t === '.' || t === 'T' || t === '') && waterDistance(x, z) >= 0.25 && !EXTRA_BLOCKED.has(`${Math.floor(x)},${Math.floor(z)}`) && fbm(x * 0.4, z * 0.4, 99, 3) >= 0.46; });
    this.street();
    this.festival();
    this.lifeAtNight();
    this.finish();
  }
  tile(x: number, y: number) { return tile(x, y); }
  walkable(x: number, y: number, bridge: boolean) { return walkable(x, y, bridge); }
  foot(x: number, z: number) { return footHeight(x, z); }

  /* ---------- buildings ---------- */

  protected extras(p: Place, x0: number, x1: number, z0: number, z1: number, doorX: number) {
    const T = p.tall;
    if (p.open) this.busStand(p, x0, x1, z0, z1);
    if (p.id === 10) this.rockyStall(z1, doorX);
    if (p.id === 6) this.cycleShop(z1);
    if (p.id === 5) this.shopFront(z1);
    if (p.id === 11) this.atm(p, z1, doorX);
    if (p.id === 12) this.cross(x0, x1, z1, T);
  }
  private busStand(p: Place, x0: number, x1: number, z0: number, z1: number) {
    const k = this.kit, pw = Math.round((x1 - x0) * PX), ph = Math.round(p.tall * PX);
    this.wallMesh(x1 - x0, p.tall, pbr(bake(pw, ph, wall(pw, ph, { paint: p.wall, band: p.band, wear: p.wear, seed: 71 }), { bump: 1.8 })), (x0 + x1) / 2, 0, z0 + 1.6, 0);
    for (const x of [x0 + 0.1, (x0 + x1) / 2 - 0.9, (x0 + x1) / 2 + 0.9, x1 - 0.1]) { k.cyl('plain', '#e8c25a', 0.09, 0.08, 0.7, x, 0, z1 - 0.1, 8); k.cyl('plain', '#f4efe2', 0.08, 0.08, p.tall - 0.7, x, 0.7, z1 - 0.1, 8); }
    k.box('plain', '#a59d90', x1 - x0, 0.12, z1 - z0 - 1.5, (x0 + x1) / 2, 0, (z0 + 1.6 + z1) / 2);
    for (const x of [x0 + 1, x1 - 1]) { k.box('wood', '#8a5a38', 1.5, 0.08, 0.42, x, 0.46, z0 + 2.1); for (const s of [-0.6, 0.6]) k.box('plain', '#6f6a66', 0.12, 0.4, 0.36, x + s, 0.1, z0 + 2.1); }
  }

  private rockyStall(z: number, x: number) {
    const k = this.kit;
    k.box('wood', '#b7743f', 1.5, 0.5, 0.55, x - 1.55, 0, z + 0.62); k.box('plain', '#e2521a', 1.56, 0.34, 0.58, x - 1.55, 0.2, z + 0.62);
    for (let i = 0; i < 3; i++) k.box('plain', ['#1f3a6e', '#2f6b4f', '#a3262a'][i], 0.26, 0.3, 0.16, x - 2.05 + i * 0.36, 0.54, z + 0.6);
    const colors = ['#e23b4e', '#f3b61f', '#2f9e8f', '#4a78d0', '#f06a2a', '#c956a8'];
    for (let i = 0; i < 12; i++) {
      const s = i < 6 ? -2.15 : 2.0, a = hash(i, 1) - 0.5, y = 2.0 + hash(i, 2) * 0.75, bx = x + s + a * 0.8, bz = z + 0.9 + hash(i, 3) * 0.3;
      k.ball('metal', colors[i % 6], 0.17, bx, y, bz, 1.18); k.bar('plain', '#f4efe2', [bx, y - 0.2, bz], [x + s, 0.6, z + 0.85], 0.009);
    }
  }
  private cycleShop(z: number) {
    const k = this.kit;
    k.cycle(3.1, z + 0.55, '#c4383a', 0.15); k.cycle(7.2, z + 0.5, '#2f6b9c', -0.2);
    for (let i = 0; i < 4; i++) k.ring('plain', '#2a272e', 0.24, 0.05, 2.62 + i * 0.08, 0.98 + (i % 2) * 0.34, z + 0.1 + i * 0.04);
    k.box('wood', '#8f5d38', 0.7, 0.34, 0.4, 8.2, 0, z + 0.4); k.box('metal', '#c4383a', 0.34, 0.16, 0.2, 8.15, 0.34, z + 0.4);
    k.cyl('metal', '#3a7d44', 0.05, 0.05, 0.6, 8.62, 0, z + 0.45, 6); k.box('metal', '#3a7d44', 0.26, 0.03, 0.03, 8.62, 0.6, z + 0.45);
  }
  private shopFront(z: number) {
    const k = this.kit, goods = [['#e2571e', '#f08a2c'], ['#d7263d', '#e84a5f'], ['#f2c230', '#f7d95c'], ['#5f9e3f', '#7bb858']];
    [18.7, 19.45, 21.55, 22.3].forEach((x, i) => {
      k.box('wood', '#9b683f', 0.64, 0.34, 0.5, x, 0, z + 0.5, 0, 0.12);
      for (let j = 0; j < 14; j++) k.ball('plain', goods[i][j % 2], 0.085, x - 0.23 + (j % 5) * 0.115, 0.4 + (j > 9 ? 0.09 : 0), z + 0.35 + Math.floor(j / 5) * 0.12);
    });
    for (let i = 0; i < 3; i++) k.cyl('plain', '#d8c08e', 0.19, 0.15, 0.42, 23.0, i === 2 ? 0.4 : 0, z + 0.3 + (i % 2) * 0.38, 9);
  }
  private atm(p: Place, z: number, x: number) {
    const k = this.kit;
    k.box('metal', '#d8e6ea', 0.52, 0.95, 0.3, x + 0.92, 0.1, z + 0.12); 
    const screen = new THREE.MeshStandardMaterial({ color: '#0b2a33', emissive: '#58e0d0', emissiveIntensity: 1.2 });
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.02), screen); s.position.set(x + 0.92, 0.86, z + 0.29); this.group.add(s);
    k.box('metal', '#3a4650', 0.3, 0.05, 0.12, x + 0.92, 0.62, z + 0.3);
    this.lamps.push(new THREE.Vector3(x + 0.5, 1.5, z + 0.8));
    k.box('plain', p.roof, 0.16, 1.7, 0.16, p.x + 0.2, 0, z + 0.1);
  }
  private cross(x0: number, x1: number, z: number, T: number) {
    // Green on purpose: the red cross is a protected emblem.
    for (const [w, h] of [[0.22, 0.7], [0.7, 0.22]]) this.kit.box('plain', '#2f9e62', w, h, 0.08, x1 - 0.7, T - 0.62 - h / 2, z + 0.03);
    this.kit.box('plain', '#e8f0ea', 0.95, 0.95, 0.04, x1 - 0.7, T - 1.1, z + 0.01);
    this.kit.box('plain', '#dfe8e6', 2.2, 0.1, 1.1, (x0 + x1) / 2 + 0.38, 1.72, z + 0.5);
  }

  protected posters(p: Place, { film, chai, notice }: Record<'film' | 'chai' | 'notice', THREE.Material>, put: (m: THREE.Material, x: number, y: number, rot: number) => void) {
    const spots: Record<number, [THREE.Material, number, number, number][]> = {
      1: [[film, 5.0 - 0.52, 0.86, 0.06]], 2: [[film, 15.95, 0.9, -0.05], [film, 20.55, 0.95, 0.04]], 3: [[notice, 2.42, 0.98, 0.02]],
      4: [[chai, 16.5, 0.94, -0.07], [film, 13.42, 0.9, 0.03]], 5: [[film, 21.15, 0.75, 0.06]], 6: [[chai, 6.45, 0.92, 0.08]], 10: [[chai, 31.4, 0.8, 0.05]], 12: [[notice, 41.1, 0.95, 0]],
    };
    for (const [m, x, y, rot] of spots[p.id] ?? []) put(m, x, y, rot);
  }

  /* ---------- bridge, street, trees ---------- */

  private bridge() {
    const k = this.kit, y = (x: number) => 0.06 + Math.sin(((x - 23.4) / 3.2) * Math.PI) * 0.16;
    for (let i = 0; i < 16; i++) { const x = 23.5 + i * 0.2; k.box('plain', ['#b98253', '#a8713f', '#c79160', '#9c6839'][Math.floor(hash(i, 3) * 4)], 0.185, 0.08, 2.1, x, y(x), 15, (hash(i, 4) - 0.5) * 0.03); }
    for (const z of [13.98, 16.02]) {
      for (let i = 0; i < 5; i++) { const x = 23.5 + i * 0.75; k.cyl('wood', '#6f4a2e', 0.06, 0.055, 0.75, x, y(x) - 0.05, z, 7); if (i < 4) k.bar('wood', '#8a5a34', [x, y(x) + 0.58, z], [x + 0.75, y(x + 0.75) + 0.58, z], 0.06); }
      for (const x of [24.3, 25.7]) k.cyl('plain', '#8d8579', 0.17, 0.14, 1.4, x, -1.2, z - (z > 15 ? 0.1 : -0.1), 9);
    }
    // the gate, there until October
    const g = new Kit();
    for (const z of [14.2, 15.8]) g.cyl('plain', '#d7d2c6', 0.09, 0.09, 0.9, 23.3, 0, z, 8);
    for (let i = 0; i < 6; i++) g.box('plain', i % 2 ? '#fff4dc' : '#c4383a', 0.08, 0.16, 0.28, 23.3, 0.58, 14.3 + i * 0.28);
    g.flush(this.gate);
    const t = canvasTexture(76, 34, (c, w, h) => { c.fillStyle = '#fff4dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7d522d'; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2); c.fillStyle = '#3b2a1a'; c.textAlign = 'center'; c.font = `700 10px ${FONT}`; c.fillText('पुल बंद · BRIDGE', w / 2, 14); c.fillText('opens October', w / 2, 27); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.67), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); s.position.set(23, 0.86, 16.35); s.rotation.x = -0.2; this.gate.add(s);
  }

  private street() {
    const k = this.kit, y = (x: number, z: number) => groundHeight(x, z);
    // lamp posts and wires
    const posts: [number, number][] = [[9.3, 9.6], [9.3, 16.4], [17.5, 16.4], [20.4, 16.35], [9.4, 22.5], [12.6, 12.4], [27.3, 16.4], [33.3, 10.6], [36.6, 16.4], [36.5, 22.4], [33.3, 6.3], [41.5, 16.4]];
    posts.forEach(([x, z]) => this.lampPost(x, z));
    for (const [a, b] of [[0, 5], [5, 1], [1, 2], [2, 3], [1, 4], [6, 8], [8, 11], [7, 10], [7, 8], [8, 9]]) {
      const [p, q] = [posts[a], posts[b]]; let last: [number, number, number] | null = null;
      for (let i = 0; i <= 8; i++) { const t = i / 8, c: [number, number, number] = [p[0] + (q[0] - p[0]) * t, 2.55 - Math.sin(t * Math.PI) * 0.35, p[1] + (q[1] - p[1]) * t]; if (last) k.bar('plain', '#2a2530', last, c, 0.018); last = c; }
    }
    // hand pump
    const px = 8.5, pz = 17.5, py = y(px, pz); k.cyl('plain', '#a9a194', 0.5, 0.5, 0.08, px, py, pz, 14); k.cyl('metal', '#3f7fa6', 0.08, 0.07, 0.85, px, py, pz, 8); k.bar('metal', '#3f7fa6', [px, py + 0.68, pz], [px + 0.24, py + 0.6, pz + 0.1], 0.06); k.bar('metal', '#59616e', [px, py + 0.88, pz], [px - 0.45, py + 0.62, pz], 0.04);
    // new town: a bench and flower beds
    const by = y(33.5, 17.5); k.box('wood', '#9b683f', 0.9, 0.06, 0.4, 33.5, by + 0.38, 17.5); k.box('wood', '#9b683f', 0.9, 0.34, 0.05, 33.5, by + 0.5, 17.3); for (const s of [-0.35, 0.35]) k.box('metal', '#3a3f48', 0.06, 0.38, 0.36, 33.5 + s, by, 17.5);
    this.bus();
    // marks on the ground
    const art = (w: number, h: number, draw: Draw) => { const m = this.poster(draw, w, h); m.alphaTest = 0.02; return m; };
    const rangoli = art(64, 64, (g) => { const c = ['#f4efe2', '#e23b6e', '#f3b61f', '#2f9e8f', '#e2571e']; for (let ring = 5; ring > 0; ring--) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + ring * 0.39; g.fillStyle = c[ring - 1]; g.beginPath(); g.ellipse(32 + Math.cos(a) * ring * 4.6, 32 + Math.sin(a) * ring * 4.6, 5, 2.6, a, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 3, 0, 7); g.fill(); });
    this.groundDecal(rangoli, 5.5, 25.85, 1.25, 1.25);
    const tracks = art(32, 128, (g, w, h) => { g.fillStyle = 'rgba(92,64,40,.42)'; for (let j = 0; j < h; j++) if (hash(j, 2) > 0.18) for (const x of [6, 23]) g.fillRect(x + Math.round(Math.sin(j / 20) * 1.5), j, 3, 1); });
    this.groundDecal(tracks, 11, 11.5, 1.2, 4.6); this.groundDecal(tracks, 11, 21.5, 1.2, 5); this.groundDecal(tracks, 16.5, 15, 1.2, 6, Math.PI / 2);
    const oil = art(48, 48, (g, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = fbm(i / 9, j / 9, 88, 4) - Math.hypot(i / w - 0.5, j / h - 0.5) * 0.9; if (v > 0.16) { g.fillStyle = `rgba(34,28,38,${Math.min(0.65, v * 1.5)})`; g.fillRect(i, j, 1, 1); } } });
    this.groundDecal(oil, 7.6, 25.6, 1.4, 1.2); this.groundDecal(oil, 19.4, 26.6, 2, 1.4);
    const zebra = art(64, 64, (g, w, h) => { for (let i = 0; i < 5; i++) for (let y2 = 0; y2 < h; y2++) for (let x = 0; x < 7; x++) if (fbm((i * 13 + x) / 5, y2 / 5, 33, 3) < 0.6) { g.fillStyle = 'rgba(250,246,232,.82)'; g.fillRect(3 + i * 13 + x, y2, 1, 1); } });
    this.groundDecal(zebra, 35, 17.2, 2, 1.1); this.groundDecal(zebra, 35, 12.6, 2, 1.1);
    const crack = art(96, 96, (g) => { const r = rng(5); g.strokeStyle = 'rgba(52,46,52,.6)'; for (let i = 0; i < 6; i++) { let x = 48, z = 48, a = r() * 6.28; g.beginPath(); g.moveTo(x, z); for (let j = 0; j < 12; j++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 4.5; z += Math.sin(a) * 4.5; g.lineTo(x, z); } g.stroke(); } });
    for (const [x, z] of [[30, 15], [38.4, 14.7], [34.8, 20.5]]) this.groundDecal(crack, x, z, 1.9, 1.9, x);
    const petals = art(96, 48, (g, w, h) => { const r = rng(9); for (let i = 0; i < 90; i++) { g.fillStyle = ['#f08a2c', '#f3b61f', '#d9485f', '#e2571e'][i % 4]; g.fillRect(r() * w, r() * h, 2, 1 + (i % 2)); } });
    this.groundDecal(petals, 20.5, 14.5, 3.2, 1.2); this.groundDecal(petals, 30.5, 14.6, 3, 1);
  }

  private bus() {
    const k = this.kit, x = 21.5, z = 26.1, b = groundHeight(x, z);
    k.box('plain', '#d9485f', 2.9, 0.62, 1.15, x, b + 0.32, z); k.box('plain', '#f3c23c', 2.92, 0.16, 1.17, x, b + 0.6, z); k.box('plain', '#fff1d0', 2.86, 0.62, 1.1, x, b + 0.94, z); k.box('plain', '#d9485f', 2.9, 0.12, 1.16, x, b + 1.55, z);
    for (let i = 0; i < 5; i++) { k.box('plain', '#33454f', 0.42, 0.36, 0.03, x - 1.1 + i * 0.52, b + 1.05, z + 0.56); }
    k.box('plain', '#33454f', 0.03, 0.44, 0.9, x + 1.44, b + 1.0, z); for (const s of [-0.38, 0.38]) k.box('metal', '#fff4c8', 0.04, 0.12, 0.16, x + 1.47, b + 0.46, z + s);
    for (const wx of [-0.95, 0.95]) for (const s of [-0.5, 0.5]) { k.cyl('plain', '#26242c', 0.27, 0.27, 0.16, x + wx, b + 0.18, z + s, 14, Math.PI / 2); k.cyl('metal', '#c9ccd2', 0.12, 0.12, 0.18, x + wx, b + 0.18, z + s, 10, Math.PI / 2); }
    for (let i = 0; i < 4; i++) k.box('wood', ['#8f5d38', '#3f7fa6', '#6aa86a', '#c98a4b'][i], 0.5, 0.26, 0.6, x - 0.9 + i * 0.58, b + 1.67, z);
  }

  private trees(quality: Quality) {
    const spots: Spot[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tile(x, y) === 'T' && !(x >= BANYAN[0] && x < BANYAN[0] + 3 && y >= BANYAN[1] && y < BANYAN[1] + 3)) spots.push({ x: x + 0.5, z: y + 0.5, s: 0.85 + hash(x, y, 7) * 0.3, kind: hash(x, y, 8) > 0.72 ? 2 : hash(x, y, 9) > 0.5 ? 1 : 0 });
    // a wood all around the town, thick enough that you never see where the world stops
    const M = MARGIN - 1;
    for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
      if (x >= -0.5 && x < W && y >= -0.5 && y < H) continue;
      const jx = x + 0.5 + (hash(x, y, 11) - 0.5) * 0.7, jz = y + 0.5 + (hash(x, y, 12) - 0.5) * 0.7;
      if (waterDistance(jx, jz) < 1.1 || hash(x, y, 10) > (quality === 'low' ? 0.28 : 0.42)) continue;
      spots.push({ x: jx, z: jz, s: 0.95 + hash(x, y, 13) * 0.5, kind: hash(x, y, 14) > 0.82 ? 2 : hash(x, y, 15) > 0.5 ? 1 : 0 });
    }
    this.banyan(this.forest(spots, quality));
  }
  private banyan(mat: THREE.Material) {
    const cx = BANYAN[0] + 1.5, cz = BANYAN[1] + 1.2, b = groundHeight(cx, cz), k = this.kit, tex = bake(128, 96, bark, { wrap: true, bump: 3 });
    const trunk = new THREE.CylinderGeometry(0.42, 0.72, 2.3, 48, 30).translate(0, 1.15, 0), p = trunk.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + Math.sin(a * 5) * 0.13 * (1.3 - p.getY(i) / 2.3); p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f); }
    trunk.computeVertexNormals();
    const t = new THREE.Mesh(trunk, pbr(tex, { displacementMap: tex.heightMap, displacementScale: 0.14 })); t.position.set(cx, b, cz); t.castShadow = t.receiveShadow = true; this.group.add(t);
    k.cyl('plain', '#c9b79a', 1.42, 1.36, 0.36, cx, b, cz, 20); k.cyl('plain', '#b5483f', 1.45, 1.45, 0.07, cx, b + 0.33, cz, 20);
    k.ring('plain', '#d7263d', 0.62, 0.03, cx, b + 1.0, cz, 0, Math.PI / 2); k.ring('plain', '#f3b61f', 0.61, 0.025, cx, b + 1.1, cz, 0, Math.PI / 2);
    for (let i = 0; i < 14; i++) { const a = hash(i, 1) * 6.28, r = 0.95 + hash(i, 2) * 0.9, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.7 - 0.2; k.bar('bark', '#a58a6c', [x, b + 2.7, z], [x + (hash(i, 3) - 0.5) * 0.2, b + 0.9 + hash(i, 4) * 0.9, z], 0.035); }
    const c = new THREE.InstancedMesh(this.canopy(70, 1.65, 1.25, 21, 0.55), mat, 1); c.setMatrixAt(0, new THREE.Matrix4().makeTranslation(cx, b + 3.15, cz - 0.35)); c.castShadow = c.receiveShadow = true; this.group.add(c);
  }

  /** Marigold strings and paper flags, shown in October to December. */
  private festival() {
    const flags = canvasTexture(128, 20, (g) => { for (let i = 0; i < 10; i++) { g.fillStyle = ['#e23b4e', '#f3b61f', '#2f9e8f', '#e2571e', '#4a78d0'][i % 5]; g.beginPath(); g.moveTo(i * 12.8, 0); g.lineTo(i * 12.8 + 11, 0); g.lineTo(i * 12.8 + 5.5, 16); g.fill(); g.fillStyle = '#0003'; g.fillRect(i * 12.8 + 4, 4, 3, 3); } });
    const mat = new THREE.MeshStandardMaterial({ map: flags, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    const hang = (x0: number, z0: number, x1: number, z1: number, y: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, 0.42, 16, 1).translate(len / 2, 0, 0), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.sin((p.getX(i) / len) * Math.PI) * 0.4);
      const m = new THREE.Mesh(g, mat); m.position.set(x0, y, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = true; this.festive.add(m);
    };
    hang(12.6, 13.9, 17.8, 14.1, 2.5); hang(17.8, 14.1, 23, 13.9, 2.4); hang(27.6, 14.1, 33.3, 13.9, 2.5); hang(9.3, 16.4, 12.6, 16.4, 2.6); hang(33.3, 16.2, 36.6, 16.4, 2.6);
    const k = new Kit();
    for (const p of PLACES) if (p.id !== 7 && p.id !== 11) { const x = p.door[0] + 0.5, z = p.y + p.h - 0.02; for (let i = 0; i < 11; i++) { const u = i / 10; k.ball('plain', i % 2 ? '#f08a2c' : '#f3c02f', 0.065, x - 0.5 + u, 1.62 - Math.sin(u * Math.PI) * 0.16, z + 0.1); } for (const s of [-0.5, 0.5]) for (let i = 0; i < 5; i++) k.ball('plain', i % 2 ? '#f08a2c' : '#f3c02f', 0.055, x + s, 1.5 - i * 0.12, z + 0.1); }
    k.flush(this.festive);
  }

  /** Fireflies by the banyan and the water, and pale glowing mushrooms at the wet edge of the canal. */
  private lifeAtNight() {
    const n = 90, pos = new Float32Array(n * 3), r = rng(31);
    for (let i = 0; i < n; i++) { const by = i % 3; pos.set(by === 0 ? [15 + r() * 8, 0.6 + r() * 2.4, 17 + r() * 6] : by === 1 ? [22.6 + r() * 5, 0.3 + r() * 1.2, r() * H] : [27 + r() * 7, 0.4 + r() * 1.4, 18.5 + r() * 7], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.fireflies = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: U.uNight, uBio: U.uBio },
      vertexShader: `uniform float uTime,uNight,uBio; varying float vA; void main(){ vec3 p=position; float s=p.x*7.3+p.z*3.1; p+=vec3(sin(uTime*.5+s),sin(uTime*.8+s*2.)*.5,cos(uTime*.43+s))*.7; vA=pow(max(sin(uTime*1.4+s*5.),0.),4.)*uBio*smoothstep(.4,1.,uNight); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(95./-v.z,2.,10.); }`,
      fragmentShader: `varying float vA; void main(){ vec2 q=gl_PointCoord-.5; if(max(abs(q.x),abs(q.y))>.32||vA<.02) discard; gl_FragColor=vec4(vec3(1.6,1.9,.5)*vA,vA); }`,
    }));
    this.fireflies.frustumCulled = false; this.group.add(this.fireflies);
    const cap = new THREE.MeshStandardMaterial({ color: '#9fe8cf', emissive: '#2ff0c0', emissiveIntensity: 0, roughness: 0.6 }); cap.userData.bio = true; this.glow.push(cap);
    const caps: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 260 && caps.length < 84; i++) { const x = i % 2 ? 23.1 + hash(i, 2) * 0.5 : 26.4 + hash(i, 2) * 0.5, z = hash(i, 3) * H; if (z > 13 && z < 17 || waterDistance(x, z) < 0.12) continue; const s = 0.05 + hash(i, 4) * 0.05, y = groundHeight(x, z); caps.push(new THREE.SphereGeometry(s, 7, 4, 0, 6.3, 0, 1.6).translate(x, y + s * 1.5, z)); this.kit.cyl('plain', '#e8f4e0', s * 0.3, s * 0.25, s * 1.6, x, y, z, 5); }
    this.group.add(new THREE.Mesh(mergeGeometries(caps), cap));
  }
}
