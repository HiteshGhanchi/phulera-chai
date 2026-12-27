import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SCATTER_GLSL } from './atmosphere';
import { U } from './shaders';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

/** Draws the scene, then adds the air between the camera and every pixel, using the depth buffer. */
class ScenePass extends Pass {
  target: THREE.WebGLRenderTarget;
  private quad: FullScreenQuad;
  private mat: THREE.ShaderMaterial;
  constructor(public scene: THREE.Scene, public camera: THREE.PerspectiveCamera, samples: number) {
    super();
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(4, 4) });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tC: { value: null }, tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uStart: { value: 10 },
        uSunDir: U.uSunDir, uSunColor: U.uSunColor, uNight: U.uNight, uHaze: U.uHaze, uScatter: U.uScatter },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tC,tD; uniform mat4 uInv; uniform vec3 uCam,uSunDir,uSunColor; uniform float uNight,uHaze,uScatter,uStart;
        ${SCATTER_GLSL}
        void main(){
          vec4 c=texture2D(tC,vUv); float z=texture2D(tD,vUv).r;
          if(z<.99999 && uScatter>.5){
            vec4 w=uInv*vec4(vec3(vUv,z)*2.-1.,1.); vec3 p=w.xyz/w.w, r=p-uCam; float d=length(r); vec3 dir=r/d;
            float low=exp(-max(p.y,0.)*.42), run=max(d-uStart,0.);
            vec3 eR=vec3(.0040,.0074,.0150)*(.5+uHaze), eM=vec3(.010+.085*uHaze*uHaze)*low;
            vec3 T=exp(-(eR+eM)*run); float k=dot(dir,uSunDir);
            vec3 sky=mix(vec3(.42,.62,.95)*uSunColor*.42, vec3(.035,.055,.13), uNight);
            vec3 inR=eR*phaseR(k)*14.*uSunColor*(1.-uNight), inM=eM*(phaseM(k,.6)*5.5*uSunColor*(1.-uNight*.85)+sky);
            c.rgb=c.rgb*T+(inR+inM)/(eR+eM)*(1.-T);
          }
          gl_FragColor=c;
        }`,
    });
    this.quad = new FullScreenQuad(this.mat);
  }
  setSize(w: number, h: number) { this.target.setSize(w, h); }
  render(renderer: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget) {
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const u = this.mat.uniforms;
    u.tC.value = this.target.texture; u.tD.value = this.target.depthTexture;
    u.uInv.value.copy(this.camera.matrixWorld).multiply(this.camera.projectionMatrixInverse);
    u.uCam.value.setFromMatrixPosition(this.camera.matrixWorld);
    u.uStart.value = this.camera.userData.hazeStart ?? 12;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(renderer);
  }
}

/** Last step: a miniature-like blur at the top and bottom, gentle colour, a soft dark edge. */
class FinishPass extends Pass {
  mat = new THREE.ShaderMaterial({
    uniforms: { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uTilt: U.uTilt, uFocus: { value: 0.5 }, uFade: { value: 0 }, uSnap: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; uniform float uTilt,uFocus,uFade;
      void main(){
        float a=smoothstep(.20,.62,abs(vUv.y-uFocus))*uTilt; vec3 c=texture2D(tC,vUv).rgb;
        if(a>.01){ float t=1.; for(int i=0;i<11;i++){ float k=(float(i)+.5)/11., g=float(i)*2.39996; c+=texture2D(tC,vUv+vec2(cos(g),sin(g))*sqrt(k)*uPx*7.*a).rgb; t+=1.; } c/=t; }
        float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,1.06);
        vec2 q=vUv-.5; c*=1.-dot(q,q)*.55;
        c*=1.-uFade;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  private quad = new FullScreenQuad(this.mat);
  render(renderer: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    this.mat.uniforms.tC.value = read.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(renderer);
  }
}

export type Quality = 'low' | 'mid' | 'high';
export const QUALITY = {
  low: { ratio: 1, shadow: 1024, reflect: 256, samples: 0, lamps: 2, ground: 2, bloom: false, every: 3 },
  mid: { ratio: 1, shadow: 2048, reflect: 512, samples: 2, lamps: 3, ground: 3, bloom: true, every: 3 },
  high: { ratio: 2, shadow: 4096, reflect: 1024, samples: 4, lamps: 6, ground: 4, bloom: true, every: 1 },
} as const;

export class Pipeline {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  scenePass: ScenePass;
  bloom: UnrealBloomPass;
  finish = new FinishPass();
  /** 1 = sharp. 3 = chunky pixels, like an old handheld. */
  chunk = 1;
  /** Drops below 1 on slow machines: fewer pixels first, everything else stays. */
  scale = 1;
  private w = 1; private h = 1;

  constructor(canvas: HTMLCanvasElement, scene: THREE.Scene, public camera: THREE.PerspectiveCamera, public quality: Quality) {
    const q = QUALITY[quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.composer = new EffectComposer(this.renderer);
    this.scenePass = new ScenePass(scene, camera, q.samples);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.55, 1.15);
    this.bloom.enabled = q.bloom;
    this.composer.addPass(this.scenePass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.finish);
  }
  resize(w = this.w, h = this.h) {
    this.w = w; this.h = h;
    const ratio = Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].ratio) * this.scale / this.chunk;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    this.renderer.domElement.style.imageRendering = this.chunk > 1 ? 'pixelated' : 'auto';
    this.finish.mat.uniforms.uPx.value.set(1 / w, 1 / h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  render() { this.composer.render(); }
}
