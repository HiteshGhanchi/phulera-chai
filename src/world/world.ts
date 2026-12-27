import * as THREE from 'three';
import { makeSky, sunDirection, sunlight } from '../gfx/atmosphere';
import { canvasTexture } from '../gfx/bake';
import { clamp, smooth } from '../gfx/noise';
import { Pipeline, QUALITY, type Quality } from '../gfx/pipeline';
import { U } from '../gfx/shaders';
import type { Look } from '../gfx/sprites';
import { Actor, type Dir } from './actor';
import type { Pt } from './map';
import { rollScenery } from './furniture';
import { buildRoom, exitOf, ORIGIN, roomFree, roomTile, sizeOf } from './rooms';
import { NEAR, type Scape, type Tick } from './scape';
import { Town } from './town';
import { Weather as Sky } from './weather';

export type View = 'walk' | 'tapri' | 'title';
export interface Weather { wet: number; haze: number; festive: boolean; bridge: boolean; rain: number; dust: number; fireworks: boolean }
type Body = Actor & { room: number; region: string };

export class World {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220);
  pipe: Pipeline;
  town: Town;
  /** The place outdoors you are in now. Others are built the first time you go there. */
  region: Scape;
  private regions = new Map<string, Scape>();
  private makers = new Map<string, (q: Quality) => Scape>();
  actors = new Map<string, Body>();
  player: Body;
  /** 0 is outside. */
  room = 0;
  view: View = 'walk';
  /** Set this to look through somebody's eyes. */
  pose: Tick['pose'] | null = null;
  private reach = 19;
  hour = 18.6; private targetHour = 18.6;
  weather: Weather = { wet: 0, haze: 0.2, festive: false, bridge: false, rain: 0, dust: 0, fireworks: false };
  private fx = new Sky();
  onStep: () => void = () => {};
  /** Extra squares you can't walk on, such as carts you have bought: "town:21,16". */
  blocked = new Set<string>();
  private rooms = new Map<number, THREE.Group>();
  private sun = new THREE.DirectionalLight('#fff', 3);
  private sky: THREE.Mesh; private skyScene = new THREE.Scene(); private pmrem: THREE.PMREMGenerator;
  private env: THREE.WebGLRenderTarget | null = null; private envHour = -99;
  private pool: THREE.PointLight[] = [];
  private eye = new THREE.Vector3(25, 3, 30); private look = new THREE.Vector3(25, 1, 14); private snap = true;
  private clock = 0; private tick = 0; private shadowEvery = 1; private slow = 0; private frames = 0;
  private bang = canvasTexture(20, 20, (g) => { g.fillStyle = '#2c1b24'; g.beginPath(); g.arc(10, 10, 10, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(10, 10, 8, 0, 7); g.fill(); g.fillStyle = '#a3262a'; g.fillRect(8, 4, 4, 7); g.fillRect(8, 13, 4, 3); });

  private sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.bang, depthTest: false, toneMapped: false }));
  shadows = true;

  constructor(canvas: HTMLCanvasElement, private quality: Quality, look: Look) {
    this.pipe = new Pipeline(canvas, this.scene, this.camera, quality);
    const q = QUALITY[quality];
    this.region = this.town = new Town(quality);
    this.regions.set('town', this.town);
    this.settle(this.town); this.scene.add(this.fx.group);
    this.camera.layers.enable(NEAR); this.sun.shadow.camera.layers.enable(NEAR);
    this.pipe.renderer.shadowMap.autoUpdate = false;
    this.sky = makeSky(U as never); this.sky.scale.setScalar(1);
    this.scene.add(this.sky);
    this.skyScene.add(makeSky(U as never));
    this.pmrem = new THREE.PMREMGenerator(this.pipe.renderer);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    Object.assign(this.sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 1, far: 90 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = quality === 'low' ? 1.5 : 3;
    this.shadowEvery = quality === 'high' ? 1 : 2;
    this.scene.add(this.sun, this.sun.target);
    for (let i = 0; i < q.lamps; i++) { const l = new THREE.PointLight('#ffb466', 0, 7, 1.7); this.pool.push(l); this.scene.add(l); }
    this.sign.scale.set(0.72, 0.72, 1); this.sign.renderOrder = 30; this.sign.visible = false; this.scene.add(this.sign);
    this.player = this.addActor('you', look, 0, 5, 14, 'down', true);
    this.applyTime(true);
  }

  addActor(id: string, look: Look, room: number, x: number, y: number, dir: Dir = 'down', isPlayer = false) {
    this.removeActor(id);
    const a: Body = Object.assign(new Actor(id, look, isPlayer), { room, region: this.region.id });
    a.place(x, y, dir);
    this.actors.set(id, a); this.scene.add(a.group);
    return a;
  }
  removeActor(id: string) { const a = this.actors.get(id); if (a) { this.scene.remove(a.group); this.actors.delete(id); } }
  setLook(look: Look) { const p = this.player, speed = p.speed; this.player = this.addActor('you', look, p.room, p.x, p.y, p.dir, true); this.player.speed = speed; }
  /** A bouncing sign over a door, when the person you need is inside. */
  beacon(at: Pt | null) { this.sign.visible = !!at; if (at) this.sign.userData.at = at; }
  mark(id: string | null) { for (const a of this.actors.values()) a.mark(a.id === id ? this.bang : null); }
  actorAt(x: number, y: number) { for (const a of this.actors.values()) if (a !== this.player && this.here(a) && a.x === x && a.y === y) return a; return null; }
  free(x: number, y: number) { return (this.room ? roomFree(this.room, x, y) : this.region.walkable(x, y, this.weather.bridge) && !this.blocked.has(`${this.region.id}:${x},${y}`)) && !this.actorAt(x, y); }
  here(a: Body) { return a.room === this.room && (this.room > 0 || a.region === this.region.id); }
  /** Counters can be talked across, as in the old handheld games. */
  overCounter(x: number, y: number) { return this.room > 0 && 'CDX'.includes(roomTile(this.room, x, y)); }
  tileAt(x: number, y: number) { return this.room ? roomTile(this.room, x, y) : this.region.tile(x, y); }

  /** Tells the world how to build a place, without building it yet. */
  chart(id: string, make: (q: Quality) => Scape) { this.makers.set(id, make); }
  private settle(r: Scape) {
    this.scene.add(r.group);
    // Prepare the mirror camera while the main one can't see small things.
    if (r.water) { const n = this.camera.layers.mask; this.camera.layers.disable(NEAR); r.water.getReflectionCamera(this.camera); this.camera.layers.mask = n; }
  }
  /** Gives back the graphics memory of a place you have left. It is sent again by itself if you return. */
  private rest(r: Scape) {
    r.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose();
      for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
    });
  }
  /** Goes to another place outdoors. */
  travel(id: string, at?: Pt, dir?: Dir) {
    let r = this.regions.get(id);
    if (!r) { r = this.makers.get(id)!(this.quality); this.regions.set(id, r); this.settle(r); }
    if (this.region !== r && this.region !== this.town) this.rest(this.region);
    this.region.group.visible = false; this.region = r; this.player.region = id;
    this.enter(0, at ?? [r.start[0], r.start[1]], dir ?? r.start[2]);
    r.festive.visible = this.weather.festive; r.gate.visible = !this.weather.bridge;
  }

  enter(id: number, at: Pt = [exitOf(id)[0], exitOf(id)[1] - 1], dir: Dir = 'up') {
    if (id && !this.rooms.has(id)) { const g = buildRoom(id); this.rooms.set(id, g); this.scene.add(g); }
    this.room = id; this.player.room = id; this.player.place(at[0], at[1], dir);
    this.region.group.visible = id === 0; this.fx.group.visible = id === 0;
    for (const [k, g] of this.rooms) g.visible = k === id;
    this.sky.visible = id === 0;
    this.scene.background = id ? new THREE.Color('#17121c') : null;
    this.snap = true; this.applyTime(true);
  }

  /** Builds a room again after something in it changed. */
  redo(id: number) {
    const g = this.rooms.get(id); if (g) { this.scene.remove(g); g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); this.rooms.delete(id); }
    if (this.room === id) this.enter(id, [this.player.x, this.player.y], this.player.dir);
  }
  /** Where a point in the town is on the screen: 0 to 1 from the left and from the top. */
  screen(x: number, y: number, z: number): Pt { const v = new THREE.Vector3(x, y, z).project(this.camera), s = v.z > 1 ? -1 : 1; return [(v.x * s + 1) / 2, (1 - v.y * s) / 2]; }

  setWeather(w: Partial<Weather>) {
    Object.assign(this.weather, w);
    U.uWet.value = this.weather.wet; U.uHaze.value = this.weather.haze;
    this.region.festive.visible = this.weather.festive; this.region.gate.visible = !this.weather.bridge;
    Object.assign(this.fx, { rain: this.weather.rain, dust: this.weather.dust, fireworks: this.weather.fireworks });
    this.applyTime(true);
  }
  setHour(h: number, now = false) { this.targetHour = h; if (now) { this.hour = h; this.applyTime(true); } }

  applyTime(force = false) {
    const dir = sunDirection(this.hour), el = Math.asin(dir.y), night = 1 - smooth(-0.14, 0.12, el), up = smooth(-0.02, 0.16, el);
    U.uNight.value = night;
    U.uSunDir.value.copy(sunDirection(this.hour)).setY(Math.max(dir.y, -0.05)).normalize();
    const c = sunlight(el), haze = 1 - this.weather.haze * 0.35;
    const moon = night > 0.55;
    if (this.room) { this.sun.color.set(moon ? '#ffd2a0' : '#fff1d8'); this.sun.intensity = moon ? 1.35 : 2.1; this.sun.position.set(-0.32, 1, 0.55); }
    else if (moon) { this.sun.color.set('#9db8ff'); this.sun.intensity = 0.62 * smooth(0.55, 1, night); this.sun.position.set(-0.4, 0.8, 0.5); }
    else { this.sun.color.copy(c).multiplyScalar(1 / Math.max(c.r, 0.01)); this.sun.intensity = 3.7 * up * haze * (0.5 + 0.5 * smooth(0, 0.5, el)); this.sun.position.copy(dir).setY(Math.max(dir.y, 0.2)); }
    this.sun.position.normalize();
    U.uSunColor.value.copy(this.sun.color).multiplyScalar(this.room ? 1 : (this.sun.intensity / 3.4));
    if (force || Math.abs(this.hour - this.envHour) > 0.35) {
      this.envHour = this.hour; const old = this.env;
      this.env = this.pmrem.fromScene(this.skyScene, 0, 0.1, 10); old?.dispose();
      this.scene.environment = this.env.texture;
    }
    this.scene.environmentIntensity = this.room ? 0.6 : 0.66 + night * 1.5 + (1 - smooth(0.15, 0.7, el)) * (1 - night) * 0.75;
    this.pipe.renderer.toneMappingExposure = this.room ? 0.95 : 1.02 + night * 0.35;
    this.region.setNight(this.room ? 0 : smooth(0.35, 0.8, night), U.uBio.value);
  }

  private aim(dt: number, pose: Tick['pose']) {
    const a = this.camera.aspect, tall = clamp(1 / a, 0, 2.2), p = this.player.group.position, [rw, rh] = this.room ? sizeOf(this.room) : [10, 8];
    let eye: THREE.Vector3, look: THREE.Vector3;
    if (pose && !this.room) { eye = pose.eye; look = pose.look; this.camera.fov = pose.fov; this.snap = true; }
    else if (this.view === 'title' && this.region !== this.town) {
      const v = this.region.vista, w = Math.sin(this.clock * 0.07) * 1.6; look = new THREE.Vector3(...v.look); look.x += w * 0.4; eye = new THREE.Vector3(...v.eye); eye.x += w; eye.z += tall * 3; this.camera.fov = v.fov + tall * 9;
    } else if (this.view === 'title') {
      const s = Math.sin(this.clock * 0.05);
      look = new THREE.Vector3(25 + s * 1.2, 1.25, 13); eye = new THREE.Vector3(24.4 + s * 2.2, 2.9, 25.5 + tall * 2); this.camera.fov = 34 + tall * 8;
    } else if (this.room) {
      const f = new THREE.Vector3(clamp(p.x - ORIGIN.x, Math.min(a > 1.2 ? 5 : 2.6, rw / 2), Math.max(a > 1.2 ? rw - 5 : rw - 2.6, rw / 2)), 0.5, a > 1.2 ? rh / 2 : clamp(p.z, 3, 5)).add(new THREE.Vector3(ORIGIN.x, 0, 0));
      look = f; eye = f.clone().add(new THREE.Vector3(0, 11.2, 12.4)); this.camera.fov = 32;
    } else {
      look = new THREE.Vector3(p.x, 0.55, p.z - 0.4); const d = a < 1 ? 15.5 : 17.5; eye = look.clone().add(new THREE.Vector3(0, d * 0.72, d * 0.72)); this.camera.fov = 30;
      const lens = this.region.lens?.(p.x, p.z); if (lens) { look.y = lens[2]; eye.set(p.x, lens[1], p.z - 0.4 + lens[0] * (a < 1 ? 0.92 : 1)); }
    }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * (this.view === 'title' ? 3.2 : 9)); this.snap = false;
    this.eye.lerp(eye, k); this.look.lerp(look, k);
    this.camera.position.copy(this.eye); this.camera.lookAt(this.look);
    this.camera.userData.hazeStart = this.view === 'tapri' ? 5 : this.eye.distanceTo(this.look) * (this.view === 'title' ? 0.35 : 0.9);
    this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
  }
  cut() { this.snap = true; }
  /** For looking at things right in front of you: sees closer, and gives the shadows finer edges. */
  near(on: boolean) {
    if (on) this.tilt = U.uTilt.value;
    this.camera.near = on ? 0.05 : 0.5; this.reach = on ? 4.5 : 19; const c = this.sun.shadow.camera, k = this.reach; Object.assign(c, { left: -k, right: k, top: k * 0.9, bottom: -k * 0.9 }); c.updateProjectionMatrix();
    this.sun.shadow.bias = on ? -0.0002 : -0.0006; this.sun.shadow.normalBias = on ? 0.006 : 0.035; U.uTilt.value = on ? 0 : this.tilt; this.view = on ? 'tapri' : 'walk'; this.region.serving = on; this.applyTime();
  }
  private tilt = 1;
  /** Where your headlights shine. */
  beam: THREE.Vector3 | null = null;
  sunAt() { return this.sun.position; }

  /** Watches real frame time and trades sharpness for speed when needed. */
  adapt(ms: number) {
    this.slow += ms; if (++this.frames < 45) return;
    const avg = this.slow / this.frames; this.slow = this.frames = 0;
    const s = this.pipe.scale, next = avg > 24 && avg < 200 ? Math.max(0.55, s - 0.12) : avg < 14 ? Math.min(1, s + 0.06) : s;
    if (next !== s) { this.pipe.scale = next; this.pipe.resize(); }
  }

  update(dt: number) {
    this.clock += dt; U.uTime.value = this.clock; if (this.room) rollScenery(dt);
    if (Math.abs(this.targetHour - this.hour) > 0.01) { this.hour += clamp(this.targetHour - this.hour, -dt * 2.2, dt * 2.2); this.applyTime(); }
    const now: Tick = { dt, time: this.clock, night: U.uNight.value, player: this.player.group.position }; if (!this.room) this.region.update(now); const pose = this.pose ?? now.pose;
    const height = this.room ? () => 0 : (x: number, z: number) => this.region.foot(x, z), origin = this.room ? ORIGIN : new THREE.Vector3();
    for (const a of this.actors.values()) {
      a.group.visible = this.here(a) && this.view !== 'tapri' && (a !== this.player || (this.view !== 'title' && !pose));
      if (a.group.visible && a.update(dt, height, origin, this.sun.position) && a === this.player) this.onStep();
    }
    U.uPlayer.value.copy(this.player.group.position);
    const door = this.sign.userData.at as Pt | undefined; if (door) this.sign.position.set(door[0] + 0.5, (this.room ? -50 : 2.35) + Math.abs(Math.sin(this.clock * 3.6)) * 0.14, door[1] + 1.2);
    this.aim(dt, pose); this.fx.update(now, this.look);
    this.sun.castShadow = this.shadows;
    this.sky.position.copy(this.camera.position);
    // Keep the shadow map around the view and move it in whole texels, so shadow edges don't crawl.
    const t = this.sun.target.position, cell = (this.reach * 2) / this.sun.shadow.mapSize.x;
    t.set(Math.round(this.look.x / cell) * cell, 0, Math.round((this.look.z - 1) / cell) * cell);
    const dir = this.sun.position.clone().normalize(); this.sun.position.copy(t).addScaledVector(dir, 40); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
    // A few real lights serve the whole town: they always sit at the lamps closest to you.
    const on = this.room ? 0 : smooth(0.35, 0.8, U.uNight.value);
    if (on > 0) { const near = [...this.region.lamps].sort((a, b) => a.distanceToSquared(this.look) - b.distanceToSquared(this.look)); this.pool.forEach((l, i) => { if (i === 0 && this.beam) { l.position.copy(this.beam); l.intensity = 16 * on; return; } if (near[i]) l.position.copy(near[i]); l.intensity = near[i] ? 9 * on : 0; }); }
    for (const l of this.pool) l.visible = on > 0;
    this.pipe.renderer.shadowMap.needsUpdate = this.tick++ % this.shadowEvery === 0;
    this.pipe.render();
    this.sun.position.copy(dir);
  }
  /** Screen point to square, for tap-to-walk. */
  pick(nx: number, ny: number): Pt | null {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const hit = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return null;
    if (this.room) hit.sub(ORIGIN);
    const x = Math.floor(hit.x), y = Math.floor(hit.z), [w, h] = this.room ? sizeOf(this.room) : [this.region.land.w, this.region.land.h];
    return x < 0 || y < 0 || x >= w || y >= h ? null : [x, y];
  }
}
