import * as THREE from 'three';

/** One small model of air drives the sky, the sun's colour, the haze and what the water reflects. */

const RAYLEIGH = [0.0464, 0.108, 0.265], MIE = 0.026;

/** Sunlight left after crossing the air. Low sun crosses more air, so it turns orange. */
export function sunlight(elevation: number) {
  const deg = THREE.MathUtils.radToDeg(Math.max(elevation, 0));
  const mass = 1 / (Math.sin(Math.max(elevation, 0)) + 0.15 * Math.pow(deg + 3.885, -1.253));
  const c = RAYLEIGH.map((b) => Math.exp(-(b + MIE) * mass * 0.62));
  return new THREE.Color(c[0], c[1], c[2]);
}

export function sunDirection(hour: number, out = new THREE.Vector3()) {
  const a = ((hour - 6) / 12) * Math.PI;
  return out.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.52).normalize();
}

export const SCATTER_GLSL = /* glsl */ `
const vec3 bR = vec3(5.8e-3, 13.5e-3, 33.1e-3); // per km
const float bM = 7.0e-3;
const float RE = 6360.0, RA = 6420.0;
float phaseR(float c){ return 0.0596831 * (1.0 + c*c); }
float phaseM(float c, float g){ float g2=g*g; return 0.1193662 * ((1.0-g2)*(1.0+c*c)) / ((2.0+g2)*pow(max(1.0+g2-2.0*g*c,1e-4),1.5)); }
float toTop(vec3 o, vec3 d){ float b=dot(o,d), c=dot(o,o)-RA*RA; return -b+sqrt(max(b*b-c,0.0)); }
vec2 density(float h){ return exp(-max(h,0.0)/vec2(8.0,1.2)); }
/* Single scattering: walk along the view ray, and at each step ask how much sun still gets there. */
vec3 scatter(vec3 dir, vec3 sun){
  dir.y = max(dir.y, 0.012); dir = normalize(dir);
  vec3 o = vec3(0.0, RE+0.4, 0.0);
  float len = min(toTop(o,dir), 420.0), ds = len/12.0;
  vec2 od = vec2(0.0); vec3 sR = vec3(0.0), sM = vec3(0.0);
  for(int i=0;i<12;i++){
    vec3 p = o + dir*(float(i)+0.5)*ds;
    vec2 d = density(length(p)-RE)*ds; od += d;
    float ls = toTop(p,sun)/4.0; vec2 ol = vec2(0.0);
    for(int j=0;j<4;j++){ vec3 q=p+sun*(float(j)+0.5)*ls; ol += density(length(q)-RE)*ls; }
    vec3 att = exp(-(bR*(od.x+ol.x) + bM*1.1*(od.y+ol.y)));
    sR += d.x*att; sM += d.y*att;
  }
  float c = dot(dir,sun);
  return 22.0*(sR*bR*phaseR(c) + sM*bM*phaseM(c,0.76));
}`;

export function makeSky(u: Record<string, THREE.IUniform>) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSunDir: u.uSunDir, uNight: u.uNight, uHaze: u.uHaze },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vD; uniform vec3 uSunDir; uniform float uNight, uHaze;
      ${SCATTER_GLSL}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 d = normalize(vD);
        vec3 day = scatter(d, uSunDir);
        float lum = dot(day, vec3(.3,.6,.1));
        day = mix(day, vec3(lum)*vec3(1.02,1.0,.96), uHaze*.5);
        vec3 night = mix(vec3(.030,.050,.115), vec3(.008,.014,.045), smoothstep(0.,.8,d.y));
        vec2 cell = floor(vec2(atan(d.z,d.x)*170., d.y*210.));
        float star = step(.9935, h2(cell)) * smoothstep(.05,.3,d.y) * (.4+.6*h2(cell+3.));
        night += star*vec3(.75,.85,1.);
        gl_FragColor = vec4(day*(1.-uNight*.97) + night*uNight, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}
