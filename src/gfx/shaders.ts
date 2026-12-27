import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { PX, sample, texture, type Baked, type Paint } from './bake';
import { GROUND_LAYERS } from './paint';

/** Values shared by every material. Change one here and the whole town follows. */
export const U = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color(1, 1, 1) },
  uNight: { value: 0 }, uHaze: { value: 0.2 }, uPlayer: { value: new THREE.Vector3() }, uWet: { value: 0 },
  // switches, 0 or 1, used by the Look panel
  uVariation: { value: 1 }, uSplat: { value: 1 }, uInterior: { value: 1 }, uCaustics: { value: 1 },
  uReflect: { value: 1 }, uBio: { value: 1 }, uScatter: { value: 1 }, uTilt: { value: 1 }, uPBR: { value: 1 },
};
export const WATER_Y = -0.3;

const HASH = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
/** Light bent by ripples gathers into bright lines. Two moving folds of the same pattern are enough to show it. */
const CAUSTIC = /* glsl */ `
float caustic(vec2 p, float t){
  vec2 q = mod(p*2.2, 6.28318)-250.0, i = q; float c = 1.0;
  for(int n=0;n<4;n++){ float s = t*(1.0-3.5/float(n+1));
    i = q + vec2(cos(s-i.x)+sin(s+i.y), sin(s-i.y)+cos(s+i.x));
    c += 1.0/length(vec2(q.x/(sin(i.x+s)/.005), q.y/(cos(i.y+s)/.005))); }
  c = 1.17-pow(c/4.0,1.4); return pow(abs(c),8.0);
}`;

export interface MapInfo { splat: THREE.Texture; height: THREE.Texture; origin: THREE.Vector2; size: THREE.Vector2 }

const arrays = new Map<Paint[], { colors: THREE.DataArrayTexture; normals: THREE.DataArrayTexture }>();
function layerArrays(layers: Paint[]) {
  const ready = arrays.get(layers); if (ready) return ready;
  const N = 128, n = layers.length;
  const col = new Uint8Array(N * N * 4 * n), nrm = new Uint8Array(N * N * 4 * n);
  layers.forEach((paint, i) => {
    const s = sample(N, N, paint, true, 1.6);
    for (let k = 0; k < N * N; k++) { s.color[k * 4 + 3] = Math.max(0, Math.min(255, s.height[k] * 255)); s.normal[k * 4 + 3] = s.orm[k * 4 + 1]; }
    col.set(s.color, i * N * N * 4); nrm.set(s.normal, i * N * N * 4);
  });
  const make = (d: Uint8Array, srgb: boolean) => {
    const t = new THREE.DataArrayTexture(d, N, N, n);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  };
  const made = { colors: make(col, true), normals: make(nrm, false) };
  arrays.set(layers, made);
  return made;
}

/** Ground: five painted layers mixed by a splat map, sharpened by each layer's own height, tinted tile by tile. */
export function groundMaterial(info: MapInfo, layers = GROUND_LAYERS, loop = 0) {
  const { colors, normals } = layerArrays(layers);
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, {
      uColors: { value: colors }, uNormals: { value: normals }, uSplatMap: { value: info.splat },
      uOrigin: { value: info.origin }, uSize: { value: info.size },
    });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */ `#include <common>
      precision highp sampler2DArray;
      varying vec3 vW; uniform sampler2DArray uColors, uNormals; uniform sampler2D uSplatMap;
      uniform vec2 uOrigin, uSize; uniform float uTime, uVariation, uSplat, uCaustics, uWet, uPBR;
      vec3 gN; float gR; float gPuddle;
      ${HASH}${CAUSTIC}`)
      .replace('#include <map_fragment>', /* glsl */ `
      vec2 pxl = (floor(vW.xz*${PX}.0)+.5)/${PX}.0;
      vec4 sp = texture2D(uSplatMap, (pxl-uOrigin)/uSize);
      if(uSplat<.5) sp = step(.5,sp);
      float w[5]; w[1]=sp.r; w[2]=sp.g; w[3]=sp.b; w[4]=sp.a; w[0]=clamp(1.-sp.r-sp.g-sp.b-sp.a,0.,1.);
      vec2 uvG = vW.xz/4.0, gx=dFdx(uvG), gy=dFdy(uvG);
      vec4 lc[5]; float best=0., second=0.;
      for(int i=0;i<5;i++){ lc[i]=vec4(0.); if(w[i]>.01){ lc[i]=textureGrad(uColors,vec3(uvG,float(i)),gx,gy); w[i]+= (lc[i].a-.5)*.42*uSplat; }
        if(w[i]>best){ second=best; best=w[i]; } else second=max(second,w[i]); }
      vec3 col=vec3(0.), nn=vec3(0.); float rr=0., tw=0.;
      for(int i=0;i<5;i++){ float k = w[i]>.01 ? clamp(w[i]-best+.09,0.,1.) : 0.; if(k>0.){
        vec4 nm=textureGrad(uNormals,vec3(uvG,float(i)),gx,gy);
        col+=lc[i].rgb*k; nn+=(nm.xyz*2.-1.)*k; rr+=nm.a*k; tw+=k; } }
      col/=tw; nn/=tw; gR=rr/tw;
      col *= mix(.74,1.,smoothstep(0.,.10,best-second)); // dark rim where two surfaces meet
      vec2 lp = vW.xz; ${loop ? `lp.x=mod(lp.x,${loop.toFixed(1)});` : ''}
      vec2 tile=floor(lp); float tv=h21(tile), th=h21(tile+17.);
      vec3 tint = vec3(1.+(th-.5)*.07, 1.+(tv-.5)*.05, 1.-(th-.5)*.09) * (.955+tv*.10);
      tint *= ${loop ? '1.' : '.93+.16*vn(vW.xz*.23)'};
      col *= mix(vec3(1.),tint,uVariation);
      gPuddle = uWet*smoothstep(.62,.68,vn(${loop ? 'mod(pxl,40.)' : 'pxl'}*.62+3.1))*step(.35,sp.r+sp.g)*step(-.12,vW.y);
      col *= 1.-.45*gPuddle; gR=mix(gR,.04,gPuddle); nn=mix(nn,vec3(0.,0.,1.),gPuddle);
      gR=mix(.9,gR,uPBR); nn=mix(vec3(0.,0.,1.),nn,uPBR);
      float under = clamp((${WATER_Y.toFixed(2)}-vW.y)*2.2,0.,1.);
      col *= mix(vec3(1.),vec3(.42,.72,.72),under);
      gN=nn; diffuseColor.rgb*=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', `vec3 wN = inverseTransformDirection(normal, viewMatrix); normal = normalize((viewMatrix*vec4(normalize(wN*gN.z+vec3(gN.x,0.,-gN.y)),0.)).xyz);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if(under>0. && uCaustics>.5){ float c=caustic(pxl,uTime*.55)+.6*caustic(pxl*1.37+7.,uTime*.4);
        reflectedLight.directDiffuse *= .75+c*3.4*smoothstep(0.,.35,under); }`);
  };
  return m;
}

/** Water: a flat mirror image, bent by ripples, over the lit canal bed. At night it glows where it is disturbed. */
export function makeWater(info: MapInfo, geometry: THREE.BufferGeometry, resolution: number, every: number) {
  const w = new Reflector(geometry, {
    textureWidth: resolution, textureHeight: resolution, multisample: 0, clipBias: 0.002,
    shader: {
      name: 'Water',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW;
        void main(){ vR=textureMatrix*vec4(position,1.); vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse, uHeight; uniform vec2 uOrigin,uSize; uniform vec3 uSunDir,uSunColor,uPlayer;
        uniform float uTime,uNight,uReflect,uBio; varying vec4 vR; varying vec3 vW;
        ${HASH}
        float wave(vec2 p){ return vn(p*vec2(3.2,2.1)+vec2(uTime*.25,-uTime*.75))*.6+vn(p*vec2(6.5,4.6)-vec2(uTime*.4,uTime*1.1))*.4; }
        void main(){
          vec2 p=(floor(vW.xz*${PX}.)+.5)/${PX}.;
          float depth=${WATER_Y.toFixed(2)}-texture2D(uHeight,(p-uOrigin)/uSize).r;
          float e=.06, h0=wave(p); vec2 n=vec2(wave(p+vec2(e,0.))-h0, wave(p+vec2(0.,e))-h0)/e*.16;
          vec3 N=normalize(vec3(-n.x,1.,-n.y)), V=normalize(cameraPosition-vW);
          float f=mix(.26,1.,pow(1.-max(dot(V,N),0.),3.));
          vec4 r=vR; r.xy+=n*vec2(.22,.34)*r.w;
          vec3 refl=min(texture2DProj(tDiffuse,r).rgb,vec3(3.));
          float lum=max(dot(uSunColor,vec3(.33)),.02);
          vec3 deep=mix(vec3(.10,.42,.44),vec3(.025,.17,.25),smoothstep(0.,.7,depth))*(lum*.55+.05);
          vec3 c=mix(deep,mix(deep*1.6,refl,uReflect),f);
          float body=mix(.22,.70,smoothstep(0.,.75,depth));
          float crest=smoothstep(.76,.80,h0)*step(.45,vn(p*vec2(9.,3.)+uTime*.3)); c+=crest*(uSunColor*.13+.01); body+=crest*.1;
          vec3 H=normalize(V+uSunDir); c+=uSunColor*pow(max(dot(N,H),0.),220.)*2.6*(1.-uNight*.6);
          float foam=1.-smoothstep(.02,.055+.03*vn(p*5.+uTime*.6),depth); 
          c=mix(c,(uSunColor*.55+.04),foam*.75); body=max(body,foam*.85);
          // Bioluminescence: tiny living lights that flash where the water is moved.
          float d=length(p-uPlayer.xz), ring=(.4+.6*smoothstep(.36,.47,abs(fract(d*.55-uTime*.55)-.5)))*smoothstep(5.,.6,d);
          float shore=smoothstep(.34,.03,depth), swirl=smoothstep(.52,.80,vn(p*1.7+vec2(sin(uTime*.2),-uTime*.35))*.65+h0*.45);
          float spark=step(.965,h21(floor(p*16.)+floor(uTime*1.5)))*swirl;
          float glow=(swirl*.55+shore*(.25+.45*h0)+ring*.9+spark*1.8)*uBio*smoothstep(.45,1.,uNight);
          c+=glow*mix(vec3(.02,.55,.75),vec3(.10,1.0,.72),h0)*1.25; body=max(body,min(glow,.92));
          gl_FragColor=vec4(c,clamp(body,0.,1.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  } as ConstructorParameters<typeof Reflector>[1]);
  const m = w.material as THREE.ShaderMaterial;
  Object.assign(m.uniforms, {
    uTime: U.uTime, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uPlayer: U.uPlayer, uNight: U.uNight, uReflect: U.uReflect, uBio: U.uBio,
    uHeight: { value: info.height }, uOrigin: { value: info.origin }, uSize: { value: info.size },
  });
  m.transparent = true;
  m.depthWrite = false;
  // The mirror image may refresh every second or third frame. Ripples hide the difference.
  const draw = w.onBeforeRender; let frame = 0;
  w.onBeforeRender = function (this: typeof w, ...a: Parameters<typeof draw>) { if (U.uReflect.value > 0.5 && frame++ % every === 0) draw.apply(this, a); };
  return w;
}

/** Windows with rooms behind them. There is no room: each pixel works out which wall its ray would hit. */
export function windowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, uInterior: U.uInterior, uSunColor: U.uSunColor, uTime: U.uTime },
    vertexShader: `attribute vec4 aRoom; varying vec2 vP; varying vec4 vRoom; varying vec3 vN, vW;
      void main(){ vRoom=aRoom; vP=(uv-.5)*aRoom.xy; vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying vec4 vRoom; varying vec3 vN,vW; uniform float uNight,uInterior,uTime; uniform vec3 uSunColor;
      ${HASH}
      void main(){
        float id=vRoom.z, lit=step(.38,vRoom.w)*uNight; vec3 day=uSunColor*.55+.05;
        vec3 rd=normalize(vW-cameraPosition), T=normalize(cross(vec3(0.,1.,0.),vN));
        vec3 d=vec3(dot(rd,T),rd.y,-dot(rd,vN));
        vec2 q=(floor(vP*${PX}.)+.5)/${PX}.;
        vec3 lo=vec3(-1.05,-.78,0.), hi=vec3(1.05,.72,1.5), o=vec3(q,0.);
        vec3 s=mix(lo,hi,step(0.,d)), tt=(s-o)/d; float t=min(tt.x,min(tt.y,tt.z)); vec3 h=o+d*t; h=(floor(h*20.)+.5)/20.;
        vec3 wallC=.55+.35*cos(6.283*(id+vec3(0.,.33,.6))), c;
        if(t==tt.z){ c=h.y<-.2?wallC*.62:wallC; // back wall with a dado, a picture and a shelf
          vec2 a=h.xy-vec2(.35-.7*step(.5,fract(id*7.)),.22); if(abs(a.x)<.17&&abs(a.y)<.2) c=abs(a.x)<.13&&abs(a.y)<.16?mix(vec3(.9,.6,.2),vec3(.3,.5,.7),step(0.,a.y)):vec3(.25,.15,.1);
        } else if(t==tt.y) c=d.y<0.?mix(vec3(.62,.42,.3),vec3(.78,.68,.55),mod(floor(h.x*5.)+floor(h.z*5.),2.)):vec3(.85);
        else c=(h.y<-.2?wallC*.5:wallC*.8);
        c*=mix(1.,.55,clamp(h.z/1.5,0.,1.));
        float tm=.75/d.z; vec3 m=o+d*tm; if(tm<t){ m=(floor(m*20.)+.5)/20.; float k=fract(id*13.); vec2 a=m.xy-vec2((fract(id*5.)-.5)*.9,-.78);
          if(k<.36){ if(abs(a.x)<.34&&a.y<.95) c=(fract(a.y*3.4)<.16?vec3(.3,.18,.1):mix(vec3(.7,.25,.2),vec3(.2,.4,.5),h21(floor(a*12.)+id)))*.8; }
          else if(k<.68){ if(length((a-vec2(0.,.86))*vec2(1.,.9))<.15) c=vec3(.16,.1,.09); else if(abs(a.x)<.2-.05*step(.6,a.y)&&a.y<.72) c=mix(vec3(.75,.3,.2),vec3(.2,.35,.6),step(.5,fract(id*3.)))*.8; }
          else if(abs(a.x)<.46&&a.y<.42) c=a.y>.36?vec3(.75,.5,.3):(abs(abs(a.x)-.4)<.05?vec3(.4,.25,.15):c); }
        vec3 room=c*mix(day*.55,vec3(1.75,1.12,.55)*1.25,lit); room*=mix(1.,.10,uNight*(1.-lit));
        if(uInterior<.5) room=mix(vec3(.33,.55,.65)*day,vec3(1.9,1.2,.5),lit)*mix(1.,.15,uNight*(1.-lit));
        // curtain on some windows, and sky on the glass
        float cu=step(.6,fract(id*29.)); if(cu>.5 && q.x>vRoom.x*.18){ room=wallC*(.55+.35*step(.5,fract(q.x*9.)))*mix(day,vec3(1.3,.8,.4),lit)*mix(1.,.12,uNight*(1.-lit)); }
        float streak=step(.5,fract((q.x+q.y)*1.6+id))*step(fract((q.x+q.y)*1.6+id),.66);
        float fr=pow(1.-max(dot(-rd,vN),0.),3.); room=mix(room,vec3(.55,.75,.9)*day*1.5,(.08+.30*fr+.10*streak)*(1.-uNight*.8));
        gl_FragColor=vec4(room,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Leaves and cloth: cut out by an alpha mask, lit as round shapes, and moved a little by the wind. */
export function cutoutMaterial(b: Baked, wind: number, extra: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ map: b.map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 at=instanceMatrix[3].xyz; float hgt=(instanceMatrix*vec4(position,1.)).y-at.y;
      #else
        vec3 at=position; float hgt=1.;
      #endif
      transformed.x += sin(uTime*1.7+at.x*.9+at.z*.6+position.y*1.3)*${wind.toFixed(3)}*max(hgt,0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  return m;
}

export { texture };
