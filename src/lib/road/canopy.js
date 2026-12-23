import * as THREE from "three"; import { TREE as D } from "./data/tree.js"; import { BARK_LOD } from "./data/lod.js";
/* Tree shadows the way the sun makes them. The sun is a disc half a degree wide, so every gap between leaves throws a soft round image of it, blurrier the higher the gap.
   We draw the canopy's shadow from many points across that disc, one per tile of an atlas, then average the tiles. It is redrawn only when the sun moves; the breeze is added where the shadow lands. */
const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const COLS = 8, ROWS = 4, N = COLS * ROWS, TREES = 3;
export function canopy(R, small) {
  const L = raw(D.leaves, Int16Array), n = small ? 7000 : L.length / 9, tile = small ? 256 : 512;
  const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uTree: { value: Array.from({ length: TREES }, () => new THREE.Vector4()) }, uSpin: { value: [.4, 2.6, 4.4] }, uRow: { value: 0 }, uRows: { value: ROWS }, uT: { value: 0 }, uWind: { value: 0 }, uMin: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(1, 1) }, uGrow: { value: small ? 1.36 : 1 } };
  const VERT = (leaf) => `attribute vec3 ${leaf ? "au,av" : "aNone"};varying vec2 q,c;uniform vec3 uSun;uniform vec4 uTree[${TREES}];uniform float uSpin[${TREES}],uRow,uT,uWind,uGrow;uniform vec2 uMin,uSize;
    void main(){int k=gl_InstanceID/${TREES},t=gl_InstanceID-k*${TREES};float id=float(k)*${ROWS}.+uRow;vec4 T=uTree[t];
      vec3 p=position;${leaf ? "q=uv;p+=(au*q.x+av*q.y)*uGrow;" : "q=vec2(0.);"}
      float h=p.y,ph=uT*1.15+float(t)*2.1;
      float a=uSpin[t],ca=cos(a),sa=sin(a);p=vec3(ca*p.x+sa*p.z,p.y,ca*p.z-sa*p.x)*T.w+T.xyz;
      vec3 A=normalize(cross(uSun,vec3(0.,.3,1.))),B=cross(uSun,A);float r=.00465*sqrt((id+.5)/${N}.),th=id*2.39996;vec3 s=normalize(uSun+(A*cos(th)+B*sin(th))*r);
      vec2 g=(p.xz-s.xz/s.y*p.y-uMin)/uSize;c=g;vec2 cell=vec2(float(k),uRow);gl_Position=vec4((cell+g)/vec2(${COLS}.,${ROWS}.)*2.-1.,0.,1.);}`;
  const mk = (geo, leaf) => { geo.instanceCount = COLS * TREES; const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT(leaf), fragmentShader: "varying vec2 q,c;void main(){if(dot(q,q)>1.||c.x<0.||c.y<0.||c.x>1.||c.y>1.)discard;gl_FragColor=vec4(0.,0.,0.,1.);}", side: THREE.DoubleSide, depthTest: false, depthWrite: false })); m.frustumCulled = false; return m; };
  const leafG = new THREE.InstancedBufferGeometry(); { const P = new Float32Array(n * 12), A = new Float32Array(n * 12), B = new Float32Array(n * 12), Q = new Float32Array(n * 8), I = new Uint32Array(n * 6), cx = [-1, 1, 1, -1], cy = [-1, -1, 1, 1];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { for (let j = 0; j < 3; j++) { P[i * 12 + k * 3 + j] = L[i * 9 + j] / 5000; A[i * 12 + k * 3 + j] = L[i * 9 + 3 + j] / 5000; B[i * 12 + k * 3 + j] = L[i * 9 + 6 + j] / 5000; } Q[i * 8 + k * 2] = cx[k]; Q[i * 8 + k * 2 + 1] = cy[k]; } I.set([0, 1, 2, 0, 2, 3].map((x) => x + i * 4), i * 6); }
    leafG.setIndex(new THREE.BufferAttribute(I, 1)); for (const [k, a, s] of [["position", P, 3], ["au", A, 3], ["av", B, 3], ["uv", Q, 2]]) leafG.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  const barkG = new THREE.InstancedBufferGeometry(); barkG.setIndex(new THREE.BufferAttribute(raw(BARK_LOD ?? D.tri, Uint16Array), 1)); barkG.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(raw(D.pos, Int16Array), (x) => x / 5000), 3));
  const leaves = mk(leafG, true), bark = mk(barkG, false), scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(leaves, bark);
  const opt = { format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, atlas = new THREE.WebGLRenderTarget(COLS * tile, ROWS * tile, opt), out = new THREE.WebGLRenderTarget(tile * 2, tile * 2, { ...opt, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: atlas.texture }, uRows: U.uRows }, depthTest: false, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 q;uniform sampler2D t;uniform int uRows;void main(){vec2 e=clamp(q,vec2(${(.5 / tile).toFixed(5)}),vec2(${(1 - .5 / tile).toFixed(5)}));float s=0.;for(int y=0;y<uRows;y++)for(int x=0;x<${COLS};x++)s+=texture2D(t,(vec2(float(x),float(y))+e)/vec2(${COLS}.,${ROWS}.)).r;gl_FragColor=vec4(s/float(uRows*${COLS}));}` })), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
  const white = new THREE.Color("#fff"), keep = new THREE.Color(), grow = U.uGrow.value; let step = 0, drawn = "";
  return { texture: out.texture, U, leaves,
    prepare(target) { R.setRenderTarget(target); const jobs = [R.compileAsync(scene, cam), R.compileAsync(qs, cam)]; R.setRenderTarget(null); return Promise.all(jobs); },
    /** anchors: where each canopy's shadow should land, as [x, z, scale]. The trees themselves stand wherever the sun needs them to, always out of frame. */
    place(anchors, sun, top) { U.uSun.value.copy(sun); anchors.forEach(([x, z, s], i) => { const y = 3.1 * s; let dx = sun.x / sun.y * y, dz = sun.z / sun.y * y; U.uTree.value[i].set(x + dx, 0, Math.min(z + dz, top - .9), s); }); },
    /** While the sun moves: a quarter of the sun's disc and half the leaves, every frame. Once it stops: the full picture, over four frames, then nothing at all. */
    render(whole) {
      const key = [...U.uSun.value.toArray(), ...U.uTree.value.flatMap((q) => q.toArray()), ...U.uMin.value.toArray(), ...U.uSize.value.toArray()].map((x) => x.toFixed(3)) + leaves.visible, moved = key !== drawn; if (!moved && step >= ROWS) return; drawn = key; if (moved) step = 0;
      const a = R.getClearAlpha(), auto = R.autoClear, sh = R.shadowMap.autoUpdate; R.getClearColor(keep); R.shadowMap.autoUpdate = false; R.autoClear = false; R.setClearColor(white, 1);
      const row = (y, full) => { leafG.setDrawRange(0, (full ? n : n >> 1) * 6); U.uGrow.value = grow * (full ? 1 : 1.36); U.uRow.value = y; atlas.scissorTest = true; atlas.scissor.set(0, y * tile, COLS * tile, tile); R.setRenderTarget(atlas); R.clear(true, false, false); R.render(scene, cam); };
      const show = (rows) => { U.uRows.value = rows; R.setRenderTarget(out); R.render(qs, cam); };
      if (whole) { for (let y = 0; y < ROWS; y++) row(y, true); step = ROWS; show(ROWS); } else if (moved) { row(0, false); show(1); } else { row(step++, true); if (step === ROWS) show(ROWS); }
      R.setRenderTarget(null); R.setClearColor(keep, a); R.autoClear = auto; R.shadowMap.autoUpdate = sh; } };
}
