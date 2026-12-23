import * as THREE from "three";
// Rain in three parts: falling streaks, crowns where drops land, and water kicked up by shoes.
const HASH = "float h1(float n){return fract(sin(n*127.1)*43758.5453);}";
export function rainfall(scene, tilt) {
  const U = { uT: { value: 0 }, uAmt: { value: 0 }, uWind: { value: 0 }, uArea: { value: new THREE.Vector2(12, 8) }, uInk: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3(0, Math.sin(tilt), -Math.cos(tilt)) } };
  const make = (n, vert, frag, extra) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv); g.instanceCount = n; g.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4)); extra?.(g); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m; };
  const streaks = make(2200, `attribute vec4 seed;varying vec2 q;varying float a;uniform float uT,uAmt,uWind;uniform vec2 uArea;${HASH}
    void main(){q=uv;float near=step(.93,seed.w),sp=1.15+seed.z*.5,c=uT*sp+seed.y*9.,n=floor(c),t=fract(c);float top=7.5,y=(1.-t)*top;vec3 d=normalize(vec3(-uWind,1.,.05));
    float x=(h1(seed.x*91.+n)-.5)*(uArea.x+4.),z=(h1(seed.y*57.+n*1.3)-.5)*(uArea.y+2.)+2.;float len=mix(.26+.30*seed.z,1.5,near),w=mix(.009+.007*seed.x,.045,near);
    vec3 p=vec3(x,0.,z)+d*(y+uv.y*len)+vec3(1.,0.,0.)*(uv.x-.5)*w;a=mix(.30+.42*seed.z,.11,near)*step(seed.x,uAmt);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    "varying vec2 q;varying float a;uniform vec3 uInk;void main(){float e=1.-pow(abs(q.x-.5)*2.,1.6);gl_FragColor=vec4(uInk,a*e*smoothstep(0.,.18,q.y)*smoothstep(1.,.35,q.y));\n#include <colorspace_fragment>\n}");
  const crowns = make(1100, `attribute vec4 seed;varying vec2 q;varying float t,a,s;uniform float uT,uAmt;uniform vec2 uArea;uniform vec3 uCam;${HASH}
    void main(){q=(uv-.5)*2.;float c=uT*(2.1+seed.z*1.3)+seed.y*9.,n=floor(c);t=fract(c)*2.2;s=seed.x*6.;float r=(.016+.030*seed.w)*(.6+t*.7);vec3 p=vec3((h1(seed.x*31.+n)-.5)*uArea.x,.02,(h1(seed.y*77.+n*1.7)-.5)*uArea.y);p+=vec3(1.,0.,0.)*q.x*r+uCam*(q.y+.35)*r;a=step(t,1.)*step(seed.w,uAmt*1.1);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    "varying vec2 q;varying float t,a,s;uniform vec3 uInk;void main(){if(a<.5)discard;vec2 e=q*vec2(1.,1.25);float d=length(e),an=atan(e.y,e.x);float rim=smoothstep(.16,.0,abs(d-.45-.35*t))*(.45+.55*step(.1,sin(an*7.+s)));float jet=smoothstep(.22,.0,length(q-vec2(0.,.1+t*.5)))*(1.-t);gl_FragColor=vec4(uInk*1.15,(rim*.38+jet*.95)*(1.-t)*(1.-t*.3));\n#include <colorspace_fragment>\n}");
  const N = 360, pos = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-9), 4), vel = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); let next = 0;
  const spray = make(N, `attribute vec4 seed,at;attribute vec3 vel;varying vec2 q;varying float a;uniform float uT;uniform vec3 uCam;
    void main(){q=(uv-.5)*2.;float t=uT-at.w;vec3 p=at.xyz+vel*t-vec3(0.,4.9*t*t,0.);a=step(0.,t)*step(t,.6)*step(0.,p.y)*(1.-t*1.3);float r=.007+.011*seed.x;p+=vec3(1.,0.,0.)*q.x*r+uCam*q.y*r*1.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    "varying vec2 q;varying float a;uniform vec3 uInk;void main(){float d=length(q);if(a<.02||d>1.)discard;gl_FragColor=vec4(uInk*1.2,a*.8*(1.-d*d*.6));\n#include <colorspace_fragment>\n}", (g) => { g.setAttribute("at", pos); g.setAttribute("vel", vel); });
  return {
    kick(p, speed, t) { for (let i = 0; i < 11; i++) { const k = next++ % N, an = Math.random() * Math.PI * 2, r = .35 + Math.random() * .9; pos.setXYZW(k, p.x + .05, .02, p.z, t); vel.setXYZ(k, Math.cos(an) * r - speed * .12, .7 + Math.random() * 1.5, Math.sin(an) * r * .8); } pos.needsUpdate = vel.needsUpdate = true; },
    update(t, wet, wind, w, h, sky, night) { const on = wet > .02; streaks.visible = crowns.visible = spray.visible = on; if (!on) return; U.uT.value = t; U.uAmt.value = wet; U.uWind.value = Math.min(.5, wind * .016); U.uArea.value.set(w, h); U.uInk.value.copy(sky).lerp(new THREE.Color("#ffffff"), .55 - night * .2); },
  };
}
