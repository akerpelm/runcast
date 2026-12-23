import * as THREE from "three";
import { gait, strideAt } from "./gait.js";
import { PEOPLE as P } from "./data/people.js"; import { PEOPLE_LOD } from "./data/lod.js";
export { gait, strideAt };
const ix = (k) => P.names.indexOf(k), TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const data = Object.fromEntries(Object.entries(P.meshes).map(([k, m]) => [k, { n: m.n, tri: raw(m.tri, Uint16Array), si: raw(m.si, Uint8Array), sw: raw(m.sw, Uint8Array), field: raw(m.field, Int16Array), pos: Object.fromEntries(Object.entries(m.pos).map(([s, v]) => [s, raw(v, Int16Array)])) }]));
/** Blender is z-up and faces -y. Here y is up and everyone faces +z, so their left is +x. */
const V = (a) => new THREE.Vector3(a[0], a[2], -a[1]);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const rot = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a), mul = (...q) => q.reduce((a, b) => a.multiply(b), new THREE.Quaternion());

const geoCache = new Map();
function geometry(name, fem) {
  const key = name + fem.toFixed(2); if (geoCache.has(key)) return geoCache.get(key);
  const d = data[name], g = new THREE.BufferGeometry(), blend = (a, b) => { const o = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) { const q = (k) => lerp(a[i * 3 + k], b[i * 3 + k], fem) / 16000; o[i * 3] = q(0); o[i * 3 + 1] = q(2); o[i * 3 + 2] = -q(1); } return new THREE.BufferAttribute(o, 3); };
  g.setIndex(new THREE.BufferAttribute(d.tri, 1)); g.setAttribute("position", blend(d.pos.m, d.pos.f)); g.computeVertexNormals();
  if (name === "skull") { const n = g.attributes.normal; for (let i = 0; i < 48; i++) { const a = i * 65, b = a + 64, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z); n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } for (let j = 0; j < 65; j++) n.setXYZ(j, 0, 1, 0); }
  if (d.pos.mj) { const h = new THREE.BufferGeometry(); h.setIndex(g.index); h.setAttribute("position", blend(d.pos.mj, d.pos.fj)); h.computeVertexNormals(); g.setAttribute("aPuff", h.attributes.position); g.setAttribute("aPuffN", h.attributes.normal); }
  const f = new Float32Array(d.n * 4); d.field.forEach((v, i) => { f[i] = v / 8000; }); g.setAttribute("aF", new THREE.BufferAttribute(f, 4));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(d.si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(d.sw, 4, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 3);
  if (PEOPLE_LOD?.[name]) g.setIndex(new THREE.BufferAttribute(raw(PEOPLE_LOD[name], Uint16Array), 1)); // normals above still come from the full mesh
  geoCache.set(key, g); return g;
}

/* Shoe: lofted foam and upper, heel (s 0) to toe (s 1), built along the foot it covers. fields: s, height, part (0 foam, 1 upper), side. */
const curve = (keys) => (t) => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] < t) i++; const [a, b] = [keys[i], keys[i + 1]], u = clamp((t - a[0]) / (b[0] - a[0])), s = u * u * (3 - 2 * u); return lerp(a[1], b[1], s); };
const SOLE = { half: curve([[0, .018], [.05, .034], [.16, .0405], [.42, .034], [.7, .048], [.86, .0445], [.96, .026], [1, .006]]), low: curve([[0, .016], [.07, .004], [.18, 0], [.72, 0], [.88, .009], [1, .034]]), high: curve([[0, .05], [.12, .041], [.5, .036], [.8, .031], [1, .042]]) };
const UP = { half: curve([[0, .02], [.05, .032], [.18, .036], [.42, .031], [.7, .043], [.88, .037], [.97, .02], [1, .005]]), top: curve([[0, .094], [.05, .104], [.12, .098], [.3, .095], [.4, .098], [.5, .086], [.72, .062], [.9, .053], [1, .044]]) };
function shoeGeometry(fem, side) {
  const j = joints(fem), a = j["foot" + side], t = j["toe" + side], g = new THREE.BufferGeometry(), dir = new THREE.Vector3(t.x - a.x, 0, t.z - a.z).normalize(), out = new THREE.Vector3(dir.z, 0, -dir.x), L = fem > .5 ? .268 : .292, w = fem > .5 ? .93 : 1, heel = new THREE.Vector3(a.x, 0, a.z).addScaledVector(dir, -L * .285);
  const pos = [], f = [], id = [], si = [], sw = [], foot = ix("foot" + side), toe = ix("toe" + side), NS = PEOPLE_LOD ? 18 : 36, NR = PEOPLE_LOD ? 12 : 20;
  for (const part of [0, 1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= NS; i++) for (let k = 0; k <= NR; k++) {
      const s = i / NS, th = k / NR * TAU, c = Math.cos(th), q = Math.sin(th), box = part ? .75 : .36, sx = Math.sign(c) * Math.abs(c) ** box, sy = Math.sign(q) * Math.abs(q) ** (part ? .85 : .5);
      const lo = part ? SOLE.high(s) - .008 : SOLE.low(s), hi = part ? UP.top(s) : SOLE.high(s) + .004, y = lerp(lo, hi, (sy + 1) / 2), up = (sy + 1) / 2, h = (part ? UP.half(s) * (1 - up ** 2.4 * (s > .5 ? .5 : .28)) : SOLE.half(s) * (1.02 - .1 * up)) * w;
      const p = heel.clone().addScaledVector(dir, s * L).addScaledVector(out, sx * h + Math.sin(s * 3) * .004 * (side === "L" ? -1 : 1)); pos.push(p.x, y, p.z); f.push(s, y, part, sx); const u = clamp((s - .64) / .14); si.push(foot, toe, 0, 0); sw.push(1 - u, u, 0, 0);
    }
    for (let i = 0; i < NS; i++) for (let k = 0; k < NR; k++) { const A = base + i * (NR + 1) + k, B = A + NR + 1; id.push(A, B, A + 1, B, B + 1, A + 1); }
  }
  g.setIndex(id); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(f, 4)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.computeVertexNormals();
  const n = g.attributes.normal; let flip = 0; for (let i = 0; i < n.count; i++) flip += n.getY(i) * (g.attributes.position.getY(i) - .05); if (flip < 0) { const ii = g.index.array; for (let i = 0; i < ii.length; i += 3) [ii[i], ii[i + 1]] = [ii[i + 1], ii[i]]; g.computeVertexNormals(); }
  return g;
}
const jc = new Map();
function joints(fem) { const k = fem.toFixed(2); if (!jc.has(k)) jc.set(k, Object.fromEntries(Object.keys(P.joints.m).map((n) => [n, V(P.joints.m[n]).lerp(V(P.joints.f[n]), fem)]))); return jc.get(k); }

/* ---- materials. Each piece is one mesh whose hems, panels and trims are cut and coloured per pixel, so edges are always clean. ---- */
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const COMMON = "varying vec4 vF;varying vec3 vR;uniform vec3 c0,c1,c2,c3,c4;uniform vec4 u0,u1,u2;uniform vec3 uNeck,uEyeP,uBrow;uniform vec4 uCollar;uniform float uEar,uLip,uOnly;";
/** Distance outside a neck opening cut like a real one: uCollar is half width, front drop, back drop, in metres below the base of the neck (negative is above). It is cut front on, so it never slides out along the shoulder. With a fourth number it is a crew neck instead: an oval ring round the neck (half width, half depth, centre), as high as that number. */
/** Prints, by number in cast.js PRINT. Everything is measured on the cloth at rest, so it moves with the wearer. */
const PRINTS = `vec3 garmentPrint(float k,vec3 col,vec3 p,bool arm,float A,float Z){
  if(k<.5)return col;float s=arm?A*.27:p.y;
  if(k<1.5)return (arm||Z<.86)&&fract(s/.044)<.38?c1:col;
  if(k<2.5){if(arm||Z>.64)return c1;return Z>.605?c2:col;}
  if(k<3.5){float d=p.x*.95+(p.y-uNeck.y+.24);if(arm)return col;return abs(d)<.042?c1:abs(d)<.054?c2:col;}
  if(k<4.5){vec2 q=arm?vec2(A*2.4,p.z*9.):vec2(atan(p.x,p.z)*1.5,p.y*8.);float n=vn(q+2.6*vn(q*.8+4.))+.35*vn(q*3.1);return n<.5?c1:n<.72?mix(c1,col,.5):n>1.02?c2:col;}
  if(k<5.5)return arm||A>-.36?c1:col;
  if(k<6.5)return mix(c1,col,smoothstep(.18,.92,arm?1.-A*.55:Z));
  if(k<7.5)return arm?col:abs(p.z-.005)<.038&&Z<.8?c1:col;
  float h=step(.5,fract(s/.062)),v=step(.5,fract((arm?p.z:atan(p.x,p.z)*.15)/.062));return mix(col,c1,(h+v)*.5);}`;
const NECKLINE = "float neckline(vec3 p){vec3 d=p-uNeck;if(uCollar.w>0.){if(d.y<-.08)return 1.;vec2 q=vec2(d.x,d.z-uCollar.z),e=uCollar.xy;float r=length(q/e)+1e-4;return min((r-1.)*r/(length(q/(e*e))+1e-4),mix(uCollar.w,uCollar.w*.24,smoothstep(0.,.06,d.z))-d.y);}float w=uCollar.x,h=.05+mix(uCollar.z,uCollar.y,smoothstep(-.05,.07,d.z)),y=min(d.y-.05,0.),r=length(vec2(d.x/w,y/h))+1e-4;return (r-1.)*r/(length(vec2(d.x/(w*w),y/(h*h)))+1e-4);}";
const PIECES = {
  body: {
    // u0: tights end (L), sock start (L), glove (0/1), shorts hide end (L). u1: sleeve hide (A), top hem hide (Z), has top, base-layer sleeve (A). u2: crop top (0/1), armhole, crop hem Z, shoe
    vert: `if(aF.y>2.3&&uFist>0.){float sd=sign(position.x);vec3 K=uKn*vec3(sd,1.,1.),D=uHd*vec3(sd,1.,1.);vec3 Np=vec3(-sd,0.,0.);Np=normalize(Np-D*dot(Np,D));vec3 q=transformed-K;float d=dot(q,D),h=dot(q,Np);vec3 side=q-D*d-Np*h;if(d>0.){float R=.021,a=min(d/R,3.6)*uFist,over=max(0.,d-3.6*R);float rr=R-h;transformed=K+side*.9+D*(rr*sin(a)+over*cos(a))+Np*(R-rr*cos(a)+over*sin(a));float nd=dot(objectNormal,D),nn=dot(objectNormal,Np);vec3 ns=objectNormal-D*nd-Np*nn;objectNormal=normalize(ns+D*(nd*cos(a)-nn*sin(a))+Np*(nn*cos(a)+nd*sin(a)));}}
      if(uEar>.5&&aF.w>.5)transformed.x=clamp(transformed.x,-.074,.074);float arm=step(0.,aF.y),leg=1.-arm;float cov=leg*step(-.45,aF.x)*step(aF.x,u0.x)*step(aF.w,.5);cov=max(cov,arm*max(step(aF.y,u1.w),u0.z*step(1.93,aF.y)));cov=max(cov,leg*step(u0.y,aF.x));if(u2.x>.5)cov=max(cov,leg*step(u2.z,aF.z)*(1.-aF.w));float tuck=u1.z*leg*(1.-aF.w)*smoothstep(u1.y-.05,u1.y+.02,aF.z);transformed+=objectNormal*(cov*.0035-tuck*.018+uGirth*(leg*(1.-aF.w)*smoothstep(-2.4,-1.2,aF.x)*(1.-smoothstep(.2,1.7,aF.x))+.4*arm*(1.-smoothstep(.2,1.4,aF.y))));`,
    frag: `float L=vF.x,A=vF.y,ZZ=vF.z;bool arm=A>0.;bool head=vF.w>.5;vec3 col=c0;if(uOnly>.5&&(arm||head||L<-.4||L>min(u0.x,1.72)))discard;
      if(!arm&&L>1.985)discard;if(head&&vR.z>.06){vec2 e=vec2(abs(vR.x)-uEyeP.x,vR.y-uEyeP.y);float by=.0365-.35*e.x*e.x*14.-e.x*.075;if(abs(e.x)<.031&&abs(e.y-by)<.0044*(1.-.5*smoothstep(0.,.031,e.x)))col=uBrow;vec2 li=vec2(vR.x,vR.y-uEyeP.y+uLip);if(vR.z>.1&&length(li*vec2(1.,3.4))<.028)col=mix(c0,vec3(.62,.16,.16),.34);}
      if(u1.z>.5&&!head){if(arm?A<u1.x-.1:(ZZ>u1.y+.035&&A<-u2.w&&neckline(vR)>.016))discard;}
      if(!arm&&!head&&u0.w>-.5&&L>-.24&&L<u0.w-.08)discard;
      if(!arm&&!head&&L>-.42&&L<u0.x){col=c1;if(L>u0.x-.035)col*=.8;}
      if(!arm&&L>u0.y){col=c2;if(L>u0.y+.05&&L<u0.y+.085||L>u0.y+.12&&L<u0.y+.155)col=c3;}
      if(arm&&A<u1.w)col=c4;
      if(arm&&u0.z>.5&&A>1.93)col=c3;
      if(u2.x>.5&&!head&&!arm&&ZZ>u2.z&&A<-u2.y){float nk=neckline(vR);if(nk>0.){col=c4;if(ZZ<u2.z+.03||nk<.008||A>-u2.y-.035)col*=.74;}}
      if(arm&&A>1.8&&A<1.93&&vR.x>0.&&u0.z<.5)col=vec3(.03);`,
  },
  // u0: sleeve end (A), hem (Z), armhole (0 = sleeved), puff. u1: vest, zip, stripe, collar height. u2: yoke Z, pattern, tuck, wet
  top: {
    vert: `transformed=mix(transformed,aPuff,u0.w);objectNormal=normalize(mix(objectNormal,aPuffN,u0.w));float ga=step(0.,aF.y);transformed+=objectNormal*uGirth*(1.-.6*ga);
      float sway=smoothstep(.75,.1,aF.z)*(1.-ga);transformed.z-=uFlow*sway*(.5+.5*sin(uT*17.+position.y*22.+position.x*9.));`,
    frag: `float L=vF.x,A=vF.y,ZZ=vF.z;bool arm=A>0.;float hemL=u0.y+.012*sin(vR.x*30.)*0.;
      if(arm&&A>u0.x)discard;if(!arm&&ZZ<hemL)discard;if(u0.z>.0&&A>-u0.z)discard;
      float nd=u1.w>1.02?9.:neckline(vR);bool col0=!arm&&nd<.012;if(!arm&&(nd<0.||ZZ>(u1.w>1.02?u1.w:1.3)))discard;
      vec3 col=c0;if(!arm&&ZZ>u2.x+.05*abs(vR.x)*4.||arm&&A<u2.y&&u2.y>0.)col=c1;
      if(u1.z>.5&&!arm){float s=ZZ-.52;if(abs(s)<.05)col=c2;if(abs(s-.09)<.018)col=c1;}
      if(u1.z>1.5&&arm&&abs(vR.z)<.012)col=c2;
      col=garmentPrint(u2.z,col,vR,arm,A,ZZ);
      if(arm&&A>u0.x-.045||!arm&&ZZ<hemL+.022||col0||u1.w>1.02&&!arm&&ZZ>u1.w-.025||u0.z>0.&&A>-u0.z-.05)col=mix(col,c3,.92);
      if(u1.y>.5&&!arm&&vR.z>0.&&abs(vR.x)<.0055)col=c2;
      if(u1.x>.5&&!arm&&A<-.34&&ZZ>.2&&ZZ<.95){col=vec3(.80,1.,.10);if(abs(ZZ-.42)<.05||abs(abs(vR.x)-.078)<.017&&ZZ>.42)col=vec3(.93,.95,1.);glowC=.32;}`,
  },
  // u0: inseam end (L), flare, waist (L), liner. u1: stripe
  shorts: {
    vert: `transformed=mix(transformed-objectNormal*.004,transformed,u0.y);float fl=smoothstep(.1,.7,aF.x);transformed+=objectNormal*uGirth*(1.-.5*fl);transformed.z-=uFlow*fl*.7*(.5+.5*sin(uT*19.+position.x*20.));`,
    frag: `float L=vF.x;if(L>u0.x+u1.y*smoothstep(.02,.12,abs(vR.x)-.1)*-1.)discard;if(L<u0.z||vF.z>u0.w)discard;vec3 col=c0;float side=abs(vR.x);if(L>u0.x-.03)col=c1;if(L<u0.z+.07)col=c2;if(u1.x>.5&&abs(vR.z-.012)<.011&&side>.09)col=c1;`,
  },
  shoe: { vert: "", frag: `vec3 col;float s=vF.x,y=vF.y;if(vF.z<.5){col=c1;if(y<.007)col=c3;float w=.018+.012*sin(s*7.+.6);if(y>w&&y<w+.0045)col=c2;if(s<.16&&y<.034-s*.05)col=c2;}else{col=c0;float d=s*1.55-y*9.;if(abs(vF.w)>.25){if(d>.03&&d<.13||d>.2&&d<.27)col=c2;}if(s<.1)col=c2;if(y>.0915&&s<.45)col=c3;if(abs(vF.w)<.42&&s>.4&&s<.66&&fract(s*26.)<.42)col=c3;}` },
  // skull pieces read ph (from the crown) and th (from the front)
  hair: { vert: `float lf=u0.x;lf*=smoothstep(u0.y+.25,u0.y-.5,aF.x)*.6+.4;transformed+=objectNormal*(lf+u0.w*(vnv(aF.xy*vec2(9.,7.))-.4));`, frag: `float ph=vF.x,t=abs(vF.y);float line=mix(u0.y,1.72,smoothstep(.62,.95,t));line=mix(line,1.95,smoothstep(1.02,1.2,t));if(u1.y<.5)line=mix(line,1.56,smoothstep(1.3,1.42,t)*(1.-smoothstep(1.8,1.95,t)));else line=mix(line,2.5,smoothstep(1.1,1.25,t));line=mix(line,u0.z,smoothstep(1.9,2.2,t));if(ph>line)discard;vec3 col=c0;if(u1.x>.5)col=mix(c0,c0*.72,step(.55,fract(vF.y*u1.x)));` },
  beanie: { vert: `float cu=smoothstep(1.02,1.1,aF.x-.5*(1.-cos(aF.y))*.5);transformed+=objectNormal*(.014+cu*.006);transformed.y+=.03*smoothstep(1.,0.,aF.x);transformed.z-=.02*smoothstep(1.,0.,aF.x);`, frag: `float e=.5*(1.-cos(vF.y))*.5,p=vF.x-e;if(p>1.36)discard;vec3 col=c0;if(p>1.06||u0.x>.5&&fract(p*4.2)<.4)col=c1;col*=.9+.1*step(.5,fract(vF.y*14.));` },
  // u0: style (0 cap, 1 visor, 2 five panel, 3 bucket, 4 backwards), extra crown height, mesh back
  cap: { vert: `transformed+=objectNormal*(.011+.005*smoothstep(1.1,.2,aF.x));float up=smoothstep(1.15,.35,aF.x);transformed.y+=.006*smoothstep(1.,0.,aF.x)+u0.y*up*(u0.x>2.5&&u0.x<3.5?1.:.55+.45*cos(aF.y));if(u0.x>2.5&&u0.x<3.5)transformed.xz+=objectNormal.xz*.006;`, frag: `float e=.34*(1.-cos(vF.y))*.5,p=vF.x-e;if(p>1.2)discard;float k=u0.x,a=abs(vF.y),b=k>3.5?a:3.14159-a;if((k<.5||k>1.5&&k<2.5||k>3.5)&&b<.39&&p>.98&&p<1.13)discard;if(k>.5&&k<1.5&&p<.9)discard;
      vec3 col=(k>3.5?3.14159-a:a)<(k>1.5&&k<2.5?.8:.62)?c1:c0;if(k>.5&&k<1.5||k>2.5&&k<3.5)col=c0;if(u0.z>.5&&a>.8&&fract(vF.x*26.)<.35)col*=.72;if(k<.5&&abs(fract(vF.y/1.0472+.5)-.5)<.018)col*=.8;if(k>1.5&&k<2.5&&a<.24&&p>.74&&p<.94)col=c3;if(p>1.12)col=c2;if(vF.x<.09&&k!=1.)col=c2;` },
  band: { vert: `transformed+=objectNormal*u0.z;`, frag: `float e=u0.w*(1.-cos(vF.y))*.5,p=vF.x-e;if(p<u0.x||p>u0.y)discard;vec3 col=c0;` },
  hood: { vert: `transformed+=objectNormal*u0.x;transformed.y+=u0.x*.4*smoothstep(1.,0.,aF.x);transformed.z-=u0.x*.5*smoothstep(1.2,3.,abs(aF.y));`, frag: `float a=vF.y/u0.y,b=(vF.x-u0.w)/u0.z;float r=a*a+b*b;if(r<1.&&vF.x>.7)discard;vec3 col=c0;if(r<1.22)col=c1;` },
  shades: { vert: "", frag: `vec3 col;if(vF.z>.5)col=c2;else{col=mix(c0,c1,clamp(vF.x*.75+abs(vF.y)*.12,0.,1.));if(vF.x<.17)col=c2;}` },
  plain: { vert: "", frag: "vec3 col=c0;" },
};
export const ramp = (...v) => { const t = new THREE.DataTexture(new Uint8Array(v), v.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
export const toonRamp = ramp(70, 70, 70, 70, 70, 175, 255, 255, 255, 255);
/** One shader holding every garment, chosen by a number, so a page with many garments compiles once. Turned on with opts.one. */
const ORDER = Object.keys(PIECES), choose = (part, end) => ORDER.map((n, i) => PIECES[n][part] || end ? `if(uKind==${i}){${PIECES[n][part]}${end ? end(n) : ""}}` : "").join("\n");
const ONE = { vert: choose("vert"), frag: "vec3 colU=vec3(0.);" + choose("frag", (n) => `/*fold:${n}*/colU=col;`) };
function inject(piece, U, m, one) {
  if (one) { U.uKind = { value: ORDER.indexOf(piece) }; m.userData.piece = piece; } const top = one || piece === "top", K = one ? "uniform int uKind;" : "";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); const p = one ? ONE : PIECES[piece];
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aF;${K}${top ? "attribute vec3 aPuff,aPuffN;" : ""}uniform float uGirth,uT,uFlow,uFist;uniform vec3 uKn,uHd;${COMMON}${NOISE.replace("float vn(", "float vnv(").replaceAll("h21", "h2v")}`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 transformed=vec3(position);" + p.vert + "vF=aF;vR=position;").replace("#include <begin_vertex>", m.isMeshDepthMaterial ? "vec3 transformed=vec3(position);vec3 objectNormal=normal;" + p.vert + "vF=aF;vR=position;" : "");
    if (m.isMeshDepthMaterial) s.vertexShader = s.vertexShader.replace("vec3 transformed=vec3(position);" + p.vert + "vF=aF;vR=position;", "");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${COMMON}${NECKLINE}uniform float uRim,uFade;uniform vec4 uHaze;${NOISE}${K}${top ? PRINTS : ""}`);
    const cut = `if(h21(gl_FragCoord.xy)>uFade)discard;float glowC=0.;${p.frag}`;
    s.fragmentShader = m.isMeshDepthMaterial ? s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${cut}`) : s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${cut}\ndiffuseColor.rgb=${one ? "colU" : "col"};`).replace("#include <opaque_fragment>", `float rimF=pow(1.-saturate(dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normalize(vViewPosition))),3.);outgoingLight+=uRim*rimF*diffuseColor.rgb;outgoingLight+=glowC*diffuseColor.rgb;if(!gl_FrontFacing)outgoingLight*=.55;outgoingLight=mix(outgoingLight,uHaze.rgb,uHaze.a);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (one ? "one" : piece) + m.type; return m;
}
const C = (h) => new THREE.Color(h);
/** How the arms are carried. spread keeps elbows clear of the ribs; checked by src/test-arms.mjs. */
export const ARM = { width: [.95, .98], drop: .13, out: .27, back: .08, girth: 6, puff: .10, inBack: -.1, inFront: .4 };
export class Figure {
  /** who: { fem, tall, girth, skin, hair, hairStyle, head }. opts: { style: "toon" | "soft", shadow } */
  constructor(who, opts = {}) {
    this.who = who; this.opts = opts; this.root = new THREE.Group(); this.fem = who.fem ?? 0; this.j = joints(this.fem); this.shared = { uGirth: { value: (who.girth ?? 0) }, uT: { value: 0 }, uFlow: { value: 0 }, uRim: { value: opts.rim ?? 0 }, uNeck: { value: this.j.neck.clone() }, uCollar: { value: new THREE.Vector4(.07, .05, .01, 0) }, uEar: { value: 0 }, uOnly: { value: 0 }, uFade: { value: 1 }, uHaze: { value: new THREE.Vector4(0, 0, 0, 0) }, uLip: { value: lerp(.090, .072, this.fem) }, uFist: { value: 1 }, uKn: { value: this.j.fingL.clone() }, uHd: { value: this.j.tipL.clone().sub(this.j.handL).normalize() }, uBrow: { value: C(who.brow ?? who.hair) }, uEyeP: { value: V(P.eyes.m[0][0]).lerp(V(P.eyes.f[0][0]), this.fem) } };
    this.bones = P.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    P.names.forEach((n, i) => { const p = P.parent[i]; this.bones[i].position.copy(this.j[n]); if (p >= 0) { this.bones[i].position.sub(this.j[P.names[p]]); this.bones[p].add(this.bones[i]); } });
    for (const s of ["L", "R"]) this.bones[ix("arm" + s)].position.multiplyScalar(ARM.width[this.fem > .5 ? 1 : 0]); this.root.add(this.bones[0]); this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones); this.b = Object.fromEntries(this.bones.map((b) => [b.name, b])); this.rest0 = this.bones[0].position.clone(); this.parts = {}; this.world = {}; this.b.head.scale.setScalar(who.headScale ?? .92); this.root.scale.setScalar(who.tall ?? 1);
    this.legLen = this.j.thighL.y; this.add("body", geometry("body", this.fem)); this.add("top", geometry("top", this.fem)); this.add("shorts", geometry("shorts", this.fem)); for (const s of "LR") this.add("shoe" + s, shoeGeometry(this.fem, s), "shoe");
    this.eyes();
  }
  add(name, geo, piece = name, skinned = true) {
    const U = { ...this.shared }; for (let i = 0; i < 5; i++) U["c" + i] = { value: C("#888") }; for (let i = 0; i < 3; i++) U["u" + i] = { value: new THREE.Vector4() };
    const mk = this.opts.style === "toon" ? new THREE.MeshToonMaterial({ gradientMap: this.opts.ramp ?? toonRamp, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ roughness: .82, sheen: .5, sheenRoughness: .6, sheenColor: "#ffffff", side: THREE.DoubleSide });
    if (piece === "body" && mk.isMeshPhysicalMaterial) { mk.sheen = .15; mk.roughness = .62; } if (piece === "shades" && mk.isMeshPhysicalMaterial) { mk.roughness = .12; mk.metalness = .5; mk.sheen = this.opts.one ? 1e-4 : 0; }
    const m = inject(piece, U, mk, this.opts.one), mesh = skinned ? new THREE.SkinnedMesh(geo, m) : new THREE.Mesh(geo, m); if (!geo.attributes.aF) geo.setAttribute("aF", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 4), 4));
    if (skinned) { mesh.bind(this.skel, new THREE.Matrix4()); mesh.frustumCulled = false; this.root.add(mesh); }
    if (this.opts.shadow) { mesh.castShadow = true; mesh.receiveShadow = this.opts.receive ?? true; mesh.customDepthMaterial = inject(piece, U, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), this.opts.one); }
    this.parts[name] = { mesh, U }; return mesh;
  }
  set(name, colors, ...us) { const { U, mesh } = this.parts[name]; mesh.visible = true; colors.forEach((c, i) => c && U["c" + i].value.set(c)); us.forEach((u, i) => u && U["u" + i].value.set(...u)); }
  skull(name, piece) { if (!this.parts[name]) this.add(name, geometry("skull", this.fem), piece); }
  /** Rigid extras hang off a bone and use rest-pose coordinates. */
  rigid(name, geo, bone, color) { if (!this.parts[name]) { const m = this.add(name, geo, "plain", false); m.position.copy(this.j[bone]).negate(); this.b[bone].add(m); } this.set(name, [color]); return this.parts[name].mesh; }
  eyes() {
    const E = [0, 1].map((k) => { const q = (s) => P.eyes[s][k]; return { c: V(q("m")[0]).lerp(V(q("f")[0]), this.fem), r: lerp(q("m")[1][0], q("f")[1][0], this.fem) }; });
    const iris = this.who.eye ?? "#3a2418"; E.forEach((e, k) => { const g = new THREE.SphereGeometry(e.r, PEOPLE_LOD ? 14 : 28, PEOPLE_LOD ? 10 : 20); g.rotateX(Math.PI / 2); g.translate(e.c.x, e.c.y, e.c.z); const n = g.attributes.position.count, f = new Float32Array(n * 4); for (let i = 0; i < n; i++) f[i * 4] = Math.hypot(g.attributes.position.getX(i) - e.c.x, g.attributes.position.getY(i) - e.c.y) / e.r + (g.attributes.position.getZ(i) < e.c.z ? 2 : 0), f[i * 4 + 1] = (g.attributes.position.getX(i) - e.c.x) / e.r, f[i * 4 + 2] = (g.attributes.position.getY(i) - e.c.y) / e.r; g.setAttribute("aF", new THREE.BufferAttribute(f, 4)); const m = this.rigid("eye" + k, g, "head", "#fff"); m.material.color?.set("#fff"); PIECES.eye ??= { vert: "", frag: "vec3 col=vF.x<.21?vec3(.02):vF.x<.45?c1*(1.25-.6*smoothstep(.36,.45,vF.x)):c0;if(vF.x<1.&&length(vF.yz-vec2(.13,.17))<.105)col=vec3(1.);" }; inject("eye", this.parts["eye" + k].U, m.material); if (m.material.isMeshPhysicalMaterial) { m.material.roughness = .15; m.material.sheen = this.opts.one ? 1e-4 : 0; } this.set("eye" + k, ["#f6f1ea", iris]); });
  }
  hide(...names) { for (const k of Object.keys(this.parts)) if (names.some((n) => k.startsWith(n))) this.parts[k].mesh.visible = false; }
  /** Dress in a kit from wardrobe(). */
  wear(k) {
    const { who } = this, s = this.shared; this.kit = k; const T = k.top, B = k.bottom, loose = T.kind !== "crop", hemZ = Math.max(-.02, T.hem ?? .0); s.uEar.value = ["hood", "hijab", "balaclava"].includes(k.head?.kind) ? 1 : 0;
    this.set("body", [who.skin, B.under ?? B.color, k.sock?.color ?? "#f4f2ec", k.gloves?.color ?? k.sock?.trim ?? "#222", T.color], [B.tight ?? -9, k.sock?.from ?? 1.72, k.gloves ? 1 : 0, B.loose ?? -1], [T.armhole ? -9 : T.sleeve ?? .55, hemZ, loose ? 1 : 0, T.under ? 1.95 : -9], [T.kind === "crop" ? 1 : 0, .24, T.hem ?? .5, T.armhole ? T.armhole + .12 : 0]);
    if (T.under) this.parts.body.U.c4.value.set(T.under);
    const cw = lerp(.069, .055, this.fem) + Math.max(0, who.girth ?? 0) * .3; s.uCollar.value.set(...(T.kind === "crop" ? [cw * 1.3, .075, .045, 0] : T.armhole ? [cw * 1.3, .055, .012, 0] : (T.collar ?? .84) < .7 ? [lerp(.074, .052, this.fem), lerp(.070, .052, this.fem), lerp(-.010, .001, this.fem), lerp(.085, .065, this.fem)] : [lerp(.093, .068, this.fem), lerp(.088, .068, this.fem), lerp(-.007, .004, this.fem), lerp(.085, .065, this.fem)]));
    if (loose) this.set("top", [T.color, T.yoke ?? T.second ?? T.color, T.accent ?? "#fff", T.trim ?? T.color], [T.sleeve ?? .55, hemZ, T.armhole ?? 0, T.puff ?? 0], [k.vest ? 1 : 0, T.zip ? 1 : 0, T.stripe ?? 0, T.collar ?? .84], [T.yoke ? T.yokeZ ?? .72 : 9, T.yokeA ?? 0, T.print ?? 0, 0]); else this.hide("top");
    if (B.loose) this.set("shorts", [B.color, B.trim ?? B.color, B.waist ?? B.color], [B.loose, B.flare ?? 1, -.36, loose ? hemZ + .045 : 9], [B.stripe ? 1 : 0, B.split ? .1 : 0, 0, 0]); else this.hide("shorts");
    for (const q of "LR") this.set("shoe" + q, [k.shoe.upper, k.shoe.foam, k.shoe.pop, k.shoe.ink ?? "#1b1c22"]);
    this.headwear(k.head, k); s.uFlow.value = k.flow ?? 0;
  }
  headwear(h = {}, k) {
    const { who } = this; this.hide("hair", "beanie", "cap", "band", "hood", "shades", "brim", "lamp", "pom", "gaiter", "tail", "bun", "puff"); const covered = ["hood", "balaclava", "hijab"].includes(h?.kind), hat = h?.kind === "beanie" || h?.kind === "cap", st = who.hairStyle ?? "short";
    if (!covered && st !== "bald") { this.skull("hair", "hair"); const curly = st === "curly" || st === "puff"; this.set("hair", [who.hair], st === "bob" ? [hat ? .014 : .022, 1.02, 2.62, 0] : hat ? [.007, 1.1, 2.3, 0] : [curly && st === "curly" ? .042 : st === "short" ? .013 : .021, st === "short" ? 1.16 : 1.06, st === "short" ? 2.3 : 2.2, st === "curly" ? .022 : 0], [st === "braids" ? 4 : 0, st === "bob" ? 1 : 0, 0, 0]); }
    if (!covered && (st === "pony" || st === "braids")) { this.tail(st); }
    if (!covered && (st === "bun" || st === "puff") ) { const c = V(P.headc.m).lerp(V(P.headc.f), this.fem), r = st === "bun" ? .036 : .058; const g = this.parts.bun ? null : new THREE.SphereGeometry(r, 20, 16).translate(c.x, c.y + (st === "bun" ? .055 : .06), c.z - .125); this.rigid("bun", g, "head", who.hair); }
    if (h?.kind === "beanie") { this.skull("beanie", "beanie"); this.set("beanie", [h.color, h.trim ?? h.color], [h.stripes ? 1 : 0, 0, 0, 0]); if (h.pom) { const c = V(P.headc.m).lerp(V(P.headc.f), this.fem); this.rigid("pom", this.parts.pom ? null : new THREE.IcosahedronGeometry(.034, 3).translate(c.x, c.y + .165, c.z - .02), "head", h.trim ?? h.color); } }
    if (h?.kind === "cap") { this.skull("cap", "cap"); const y = h.style ?? "cap", K = { cap: 0, visor: 1, five: 2, bucket: 3, back: 4 }[y], part = y === "bucket" ? "brimRound" : y === "back" ? "brimBack" : "brim"; this.set("cap", [h.color, h.panel ?? h.color, h.trim ?? h.color, h.badge ?? h.trim ?? h.color], [K, [0, 0, .014, .012, 0][K], h.mesh ? 1 : 0, 0]); this.rigid(part, this.parts[part] ? null : y === "bucket" ? this.roundBrim() : this.brim(y === "back"), "head", h.brim ?? h.trim ?? h.color); }
    if (h?.kind === "band") { this.skull("band", "band"); this.set("band", [h.color], [.92, 1.2, .0135, .5]); }
    if (covered) { this.skull("hood", "hood"); const q = { hood: [.021, .82, .74, 1.86], balaclava: [.007, .8, .2, lerp(1.95, 1.87, this.fem)], hijab: [.013, .7, .68, 1.9] }[h.kind]; this.set("hood", [h.color, h.trim ?? h.color], q); }
    if (k?.shades) { if (!this.parts.shades) { const m = this.add("shades", this.visor(), "shades", false); m.position.copy(this.j.head).negate(); this.b.head.add(m); } this.set("shades", [k.shades.color ?? "#20243a", k.shades.sheen ?? "#ff8a3c", k.shades.frame ?? "#14151b"], [lerp(1.81, 1.73, this.fem), 0, 0, 0]); }
    if (k?.lamp) { this.skull("bandlamp", "band"); this.set("bandlamp", ["#17181f"], [1.0, 1.075, hat ? .024 : covered ? .026 : .017, .4]); const c = V(P.headc.m).lerp(V(P.headc.f), this.fem); this.rigid("lamp", this.parts.lamp ? null : new THREE.BoxGeometry(.036, .026, .026).translate(c.x, c.y + .052, c.z + .137), "head", "#fffbe0"); this.parts.lamp.mesh.material.emissive?.set("#fff3b8"); }
    if (covered || k?.gaiter) k = { ...k, gaiter: { color: covered && !k.gaiter ? h.color : k.gaiter.color } }; if (k?.gaiter && !this.parts.gaiter) { const a = this.j.neck, b = this.j.head, r = lerp(.066, .054, this.fem), pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(new THREE.Vector2(r * (1.13 + .13 * Math.sin(u * 9) * (1 - u * .4) + .12 * (1 - u)), lerp(-.012, b.y - a.y + .012, u))); } const g = new THREE.LatheGeometry(pts, 36); g.scale(1, 1, 1.12); g.rotateX(.16); g.translate(0, a.y, a.z - .004); this.rigid("gaiter", g, "neck", k.gaiter.color); } else if (k?.gaiter) this.rigid("gaiter", null, "neck", k.gaiter.color);
  }
  visor() { const e = this.shared.uEyeP.value, g = new THREE.BufferGeometry(), p = [], f = [], id = [], N = 40, M = 8, w = lerp(.092, .089, this.fem), d = e.z + .068, T = 1.12;
    for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { const t = (i / N * 2 - 1) * T, a = Math.abs(t), u = k / M, top = e.y + .021 - a * .004, bot = e.y - .026 + .017 * Math.exp(-t * t * 90) + .016 * Math.max(0, a - .55) ** 1.2; p.push(w * Math.sin(t) * 1.03, lerp(top, bot, u), d * Math.cos(t) ** .8 - u * .006); f.push(u, t, 0, 0); }
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; id.push(a, a + 1, b, b, a + 1, b + 1); }
    for (const s of [1, -1]) { const o = p.length / 3, x = w * Math.sin(T) * 1.03, z = d * Math.cos(T) ** .8; for (let i = 0; i <= 6; i++) for (const y of [.019, .009]) { const u = i / 6; p.push(s * (x + .004 * u), e.y + y - .006 * u, lerp(z, -.012, u)); f.push(0, 0, 1, 0); } for (let i = 0; i < 6; i++) { const a = o + i * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    g.setIndex(id); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(f, 4)); g.computeVertexNormals(); return g; }
  /** Bucket hat brim: a ring that slopes down and out. */
  roundBrim() { const c = V(P.headc.m).lerp(V(P.headc.f), this.fem), g = new THREE.BufferGeometry(), p = [], id = [], N = 56, M = 5; for (const s of [0, 1]) for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { const t = i / N * TAU, u = k / M, z = Math.cos(t); p.push(c.x + Math.sin(t) * (.103 + u * .052), c.y + .052 - .026 * (1 - z) * .5 - u * .034 - s * .004 + .012 * u * u, c.z + z * ((z > 0 ? .117 : .124) + u * .05)); } for (const s of [0, 1]) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = s * (N + 1) * (M + 1) + i * (M + 1) + k, b = a + M + 1; id.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(id); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  brim(back) { if (back) { const c = V(P.headc.m).lerp(V(P.headc.f), this.fem); return this.brim().translate(-c.x, 0, -c.z).rotateY(Math.PI).translate(c.x, -.03, c.z - .004); } const c = V(P.headc.m).lerp(V(P.headc.f), this.fem), g = new THREE.BufferGeometry(), p = [], id = [], N = 24, M = 8; for (const s of [0, 1]) for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { const t = (i / N - .5) * 1.9, u = k / M, rx = .106, x = Math.sin(t) * rx * (1 + .02 * u), z0 = Math.cos(t) * .118, reach = .072 * Math.cos(t * .82) ** .55; p.push(c.x + x, c.y + .052 - u * .02 - .10 * x * x * 12 * (.45 + u * .55) * .35 - s * .003 - (1 - Math.cos(t)) * .012, c.z + z0 + u * reach + .004); } for (const s of [0, 1]) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = s * (N + 1) * (M + 1) + i * (M + 1) + k, b = a + M + 1; id.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(id); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
  tail(kind) {
    if (!this.parts.tail) { const c = V(P.headc.m).lerp(V(P.headc.f), this.fem), n = kind === "braids" ? 5 : 1, geos = []; this.tailBase = new THREE.Vector3(0, c.y + .035, c.z - .128); const pos = [], id = [], N = 14, R = 10; for (let q = 0; q < n; q++) { const off = (q - (n - 1) / 2) * .016, b = pos.length / 3; for (let i = 0; i <= N; i++) for (let k = 0; k <= R; k++) { const u = i / N, a = k / R * TAU, r = n > 1 ? .0085 * (1 + .25 * Math.sin(u * 40)) * (1 - u * .3) : .034 * Math.sin(clamp(u * .84 + .1) * Math.PI) ** .7 * (1 - u * .25) + .002; pos.push(off * (1 + u) + Math.cos(a) * r, -u * (n > 1 ? .2 : .2), Math.sin(a) * r * 1.0); } for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const A = b + i * (R + 1) + k, B = A + R + 1; id.push(A, A + 1, B, B, A + 1, B + 1); } } const g = new THREE.BufferGeometry(); g.setIndex(id); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = this.add("tail", g, "plain", false); m.position.copy(this.tailBase).sub(this.j.head); this.b.head.add(m); }
    this.set("tail", [this.who.hair]);
  }
  /** Set a bone's orientation in the figure's own space (rest pose is identity for every bone). */
  aim(n, q) { const p = P.parent[ix(n)], w = p >= 0 ? this.world[P.names[p]] : null; this.world[n] = q; this.b[n].quaternion.copy(w ? w.clone().invert().multiply(q) : q); }
  hang(n, to) { const k = n + to; return (this.hangs ??= {})[k] ??= new THREE.Quaternion().setFromUnitVectors(this.j[to].clone().sub(this.j[n]).normalize(), DOWN); }
  fist(s, amt) { const g = s === "L" ? 1 : -1; this.aim("fing" + s, this.world["hand" + s].clone().multiply(rot(Z, -g * amt))); }
  ground(lift = 0) {
    this.b.hips.position.copy(this.rest0); this.root.updateMatrixWorld(true); const inv = this.root.getWorldScale(new THREE.Vector3()).y, o = this.root.getWorldPosition(new THREE.Vector3()).y; let low = 9; const v = new THREE.Vector3();
    for (const s of "LR") { const a = this.j["foot" + s], t = this.j["toe" + s]; for (const [b, z, y] of [["foot" + s, -.07, .006], ["foot" + s, .1, 0], ["toe" + s, .10, .012], ["toe" + s, .15, .03]]) { v.set(a.x, y, a.z + z).sub(this.j[b]); this.b[b].localToWorld(v); low = Math.min(low, (v.y - o) / inv); } }
    this.b.hips.position.y += lift - low;
  }
  /** Running: phase 0..1 covers two steps. speed in m/s sets cadence, knee drive, elbow angle and lean. */
  run(phase, speed, { look = 0 } = {}) {
    const g = gait(speed), S = strideAt(phase, g), c = Math.cos((phase - .02) * TAU), lean = S.lean, yaw = -c * .10, step = (phase * 2 % 1 + 1) % 1;
    this.aim("hips", mul(rot(Y, yaw), rot(X, lean * .6), rot(Z, Math.sin(phase * TAU) * .05))); this.aim("spine", mul(rot(Y, yaw * -.2), rot(X, lean * .9))); this.aim("chest", mul(rot(Y, -yaw * 1.5), rot(X, lean * 1.05), rot(Z, -Math.sin(phase * TAU) * .025))); this.aim("neck", mul(rot(Y, -yaw * .4 + look * .5), rot(X, lean * .8 + .04))); this.aim("head", mul(rot(Y, look), rot(X, .03 + Math.sin(phase * 2 * TAU) * .012)));
    for (const [s, leg, arm, m] of [["L", S.near, S.armN, 1], ["R", S.far, S.armF, -1]]) {
      const q = leg.hip, th = Math.atan2(leg.knee[0] - q[0], leg.knee[1] - q[1]), sh = th - leg.bend, H = (a, b) => this.hang(a + s, b + s);
      this.aim("thigh" + s, mul(rot(Z, -m * .045), rot(X, -th), H("thigh", "shin"))); this.aim("shin" + s, mul(rot(Z, -m * .03), rot(X, -sh), H("shin", "foot"))); this.aim("foot" + s, rot(X, -leg.foot)); this.aim("toe" + s, rot(X, -leg.foot - clamp(-leg.foot * .75, 0, .6) * (this.toeOff(phase + (s === "R" ? .5 : 0), g))));
      const p = phase + (s === "R" ? .5 : 0), sw = Math.cos((p + .07) * TAU), up = (-13 - sw * g.arm) * Math.PI / 180, el = (g.elbow - 10 * Math.cos((p + .15) * TAU)) * Math.PI / 180, fwd = clamp(.5 - sw * .5);
      this.aim("clav" + s, mul(this.world.chest, rot(Y, m * up * .12), rot(Z, m * -ARM.drop))); this.aim("arm" + s, mul(rot(Y, -yaw * 1.2), rot(Z, m * this.spread(up)), rot(X, -up), H("arm", "fore"))); this.aim("fore" + s, mul(rot(Y, -yaw * 1.2 - m * lerp(ARM.inBack, ARM.inFront, fwd)), rot(Z, m * .06), rot(X, -(up + el)), H("fore", "hand"))); this.aim("hand" + s, this.world["fore" + s].clone()); this.fist(s, 0), this.shared.uFist.value = 1;
    }
    const st = 60 / g.spm, tc = g.s * 2 * st, t = step * st, tf = st - tc, air = t > tc ? (981 * tf / 2 * (t - tc) - 981 * (t - tc) ** 2 / 2) / 100 : 0; this.ground(air * .92);
    const tl = this.parts.tail; if (tl) tl.mesh.rotation.set(.75 + Math.sin(phase * 2 * TAU + 1) * .3 + speed * .05, 0, Math.sin(phase * TAU) * .28);
    this.shared.uT.value = phase * st * 2; return g;
  }
  spread(up) { return ARM.out + ARM.back * clamp(-up / .7) + (this.who.girth ?? 0) * ARM.girth + (this.kit?.top.puff ?? 0) * ARM.puff; }
  toeOff(p, g) { const q = ((p % 1) + 1) % 1 / g.s; return q > .5 && q < 1.15 ? 1 : 0; }
  /** Standing in front of the mirror. t seconds; act 0..1 plays a look-down-and-tug when clothes change. */
  stand(t, { act = 0, look = 0, nod = 0, turn = 0 } = {}) {
    const br = Math.sin(t * 1.5) * .012, sw = Math.sin(t * .55) * .03; this.aim("hips", mul(rot(Y, turn * .4 + sw * .6), rot(Z, .035 + sw * .5))); this.aim("spine", mul(rot(Y, turn * .6), rot(Z, -.01), rot(X, br))); this.aim("chest", mul(rot(Y, turn * .8), rot(Z, -.03 - sw * .4), rot(X, -br + act * .08))); this.aim("neck", mul(rot(Y, look * .5 + turn * .6), rot(X, act * .22 + nod * .4))); this.aim("head", mul(rot(Y, look + turn * .4), rot(X, act * .38 + nod), rot(Z, -.05 + sw)));
    for (const [s, m] of [["L", 1], ["R", -1]]) {
      const H = (a, b) => this.hang(a + s, b + s), out = s === "L" ? .06 : .14; this.aim("thigh" + s, mul(rot(Z, m * out), rot(X, s === "R" ? -.10 : 0), H("thigh", "shin"))); this.aim("shin" + s, mul(rot(Z, m * out * .7), rot(X, s === "R" ? .12 : .02), H("shin", "foot"))); this.aim("foot" + s, rot(Y, m * .22)); this.aim("toe" + s, this.world["foot" + s].clone());
      const lift = act * (s === "L" ? 1 : .85); this.aim("clav" + s, mul(this.world.chest, rot(Z, m * -br * 2))); this.aim("arm" + s, mul(rot(Y, turn * .8), rot(Z, m * (.115 + lift * .22 + br)), rot(X, .06 + lift * .1), H("arm", "fore"))); this.aim("fore" + s, mul(rot(Y, turn * .8 - m * lift * .95), rot(Z, m * .05), rot(X, -.22 - lift * 1.15), H("fore", "hand"))); this.aim("hand" + s, mul(this.world["fore" + s], rot(Z, m * -.1))); this.fist(s, 0), this.shared.uFist.value = .28 + lift * .3;
    }
    this.ground(0); if (this.parts.tail) this.parts.tail.mesh.rotation.set(-.28, 0, .62 + sw * 1.5); this.shared.uT.value = t;
  }
  dispose() { for (const { mesh } of Object.values(this.parts)) { mesh.material.dispose(); mesh.customDepthMaterial?.dispose(); } this.root.removeFromParent(); }
}
