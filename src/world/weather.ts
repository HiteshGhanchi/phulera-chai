import * as THREE from 'three';
import { rng } from '../gfx/noise';
import { U } from '../gfx/shaders';
import type { Tick } from './scape';

/** Rain, dust and fireworks. They follow the view, so one small cloud of points is enough for any place. */
export class Weather {
  group = new THREE.Group();
  rain = 0; dust = 0; fireworks = false;
  private drops: THREE.LineSegments; private rings: THREE.InstancedMesh; private motes: THREE.Points; private sparks: THREE.Points;
  private amount = { value: 0 }; private bits = { value: 0 }; private boom = { value: 0 };

  constructor() {
    const r = rng(404), n = 900, p = new Float32Array(n * 6), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = r() * 26, y = r() * 13, z = r() * 24; p.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uNight: U.uNight, uAmount: this.amount, uAt: { value: new THREE.Vector3() } },
      vertexShader: `attribute float aEnd; uniform float uTime,uAmount; uniform vec3 uAt; varying float vA;
        void main(){ vec3 p=position; vec3 o=uAt-vec3(13.,1.,12.); p.y=mod(p.y-uTime*(13.+fract(p.x*7.)*4.),13.); p.x=mod(p.x-o.x+p.y*.12,26.)+o.x; p.z=mod(p.z-o.z,24.)+o.z; p.y+=aEnd*.55; p.x+=aEnd*.07;
        vA=step(fract(position.x*3.7+position.z*1.9),uAmount)*(.25+.5*aEnd); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying float vA; uniform float uNight; void main(){ if(vA<.02) discard; gl_FragColor=vec4(mix(vec3(.72,.82,.92),vec3(.25,.34,.5),uNight),vA*.62); }`,
    }));
    // where drops land, a ring opens and fades
    const ring = new THREE.RingGeometry(0.75, 1, 8).rotateX(-Math.PI / 2), m = 160, seed = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) seed[i] = r();
    ring.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 3));
    this.rings = new THREE.InstancedMesh(ring, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uAmount: this.amount, uAt: (this.drops.material as THREE.ShaderMaterial).uniforms.uAt },
      vertexShader: `attribute vec3 aSeed; uniform float uTime,uAmount; uniform vec3 uAt; varying float vA;
        void main(){ float t=uTime*1.6+aSeed.z*9.; float k=fract(t), c=floor(t); vec2 q=fract(aSeed.xy+vec2(c*.371,c*.713)); vec3 at=vec3(floor(uAt.x/2.)*2.+(q.x-.5)*24.,.045,floor(uAt.z/2.)*2.+(q.y-.5)*20.);
        vA=(1.-k)*step(aSeed.z,uAmount); gl_Position=projectionMatrix*viewMatrix*vec4(at+position*(.03+k*.17),1.); }`,
      fragmentShader: `varying float vA; void main(){ if(vA<.03) discard; gl_FragColor=vec4(.78,.88,.95,vA*.55); }`,
    }), m);
    const q = new Float32Array(700 * 3); for (let i = 0; i < q.length; i += 3) q.set([r() * 28, r() * 6, r() * 24], i);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(q, 3));
    this.motes = new THREE.Points(dg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uBits: this.bits, uAt: (this.drops.material as THREE.ShaderMaterial).uniforms.uAt },
      vertexShader: `uniform float uTime,uBits; uniform vec3 uAt; varying float vA; void main(){ vec3 p=position, o=uAt-vec3(14.,.2,12.); p.x=mod(p.x+uTime*(3.+fract(p.y*5.)*4.)-o.x,28.)+o.x; p.z=mod(p.z+sin(uTime+p.y*4.)*.6-o.z,24.)+o.z; p.y+=sin(uTime*2.+position.x)*.4; vA=step(fract(position.x*5.3),uBits)*.55; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(70./-v.z*(.5+fract(position.z*3.)),1.5,8.); }`,
      fragmentShader: `varying float vA; void main(){ if(vA<.02) discard; gl_FragColor=vec4(.80,.62,.40,vA); }`,
    }));
    // seven shells, each a ball of sparks that falls and cools
    const S = 7, K = 110, sp = new Float32Array(S * K * 3), sh = new Float32Array(S * K);
    for (let s = 0; s < S; s++) for (let i = 0; i < K; i++) { const v = 1 - (2 * (i + 0.5)) / K, a = i * 2.39996, w = Math.sqrt(1 - v * v), j = 0.85 + r() * 0.3, o = (s * K + i) * 3; sp.set([Math.cos(a) * w * j, v * j, Math.sin(a) * w * j], o); sh[s * K + i] = s; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); fg.setAttribute('aShell', new THREE.BufferAttribute(sh, 1));
    this.sparks = new THREE.Points(fg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uBoom: this.boom, uAt: (this.drops.material as THREE.ShaderMaterial).uniforms.uAt },
      vertexShader: `attribute float aShell; uniform float uTime,uBoom; uniform vec3 uAt; varying float vA; varying vec3 vC;
        float h(float n){ return fract(sin(n*91.7)*4375.5); }
        void main(){ float t=uTime*.42+aShell*.143*3., k=fract(t), c=floor(t)*7.+aShell; vec3 at=uAt+vec3((h(c)-.5)*20.,5.+h(c+.3)*4.,-9.-h(c+.6)*5.);
        float up=smoothstep(0.,.25,k), open=clamp((k-.25)/.75,0.,1.); vec3 p=at; p.y=mix(0.,at.y,up); p+=position*(1.-pow(1.-open,3.))*(2.1+h(c+.9)); p.y-=open*open*1.5;
        vC=.55+.45*cos(6.283*(h(c+.5)+vec3(0.,.33,.67))); vA=uBoom*(k<.25?.5:pow(1.-open,1.4)*(.6+.4*sin(uTime*30.+position.x*40.))); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(110./-v.z,2.,7.); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ if(vA<.02) discard; gl_FragColor=vec4(vC*2.6*vA,vA); }`,
    }));
    for (const o of [this.drops, this.rings, this.motes, this.sparks]) { o.frustumCulled = false; o.renderOrder = 8; o.layers.set(1); this.group.add(o); }
  }
  update(t: Tick, look: THREE.Vector3) {
    const ease = (u: { value: number }, to: number) => { u.value += (to - u.value) * Math.min(1, t.dt * 2.5); };
    ease(this.amount, this.rain); ease(this.bits, this.dust); ease(this.boom, this.fireworks ? 0.25 + t.night * 0.75 : 0);
    (this.drops.material as THREE.ShaderMaterial).uniforms.uAt.value.copy(look);
    this.drops.visible = this.rings.visible = this.amount.value > 0.02; this.motes.visible = this.bits.value > 0.02; this.sparks.visible = this.boom.value > 0.02;
  }
}
