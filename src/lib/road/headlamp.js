import * as THREE from "three";
// A headlamp: a faint shaft from the forehead, and the pool of light it throws on the road ahead.
/** Where the small lettering is, 0 to 1. The beam dims there, or white labels vanish into it. quiet: boxes in canvas pixels, from the bottom left, as (left, bottom, right, top). */
export const QUIET = "uniform vec4 quiet[2];uniform float feather;float lettered(){float h=0.;for(int i=0;i<2;i++){vec2 d=max(max(quiet[i].xy-gl_FragCoord.xy,gl_FragCoord.xy-quiet[i].zw),0.);h=max(h,1.-smoothstep(0.,feather,length(d)));}return h;}";
const SHAFT = QUIET + "varying vec2 q;uniform float k;void main(){float y=abs(q.y-.5)*2.;float a=(1.-smoothstep(.05,1.,y))*pow(1.-q.x,1.25)*(.55+.9*exp(-q.x*9.));gl_FragColor=vec4(vec3(1.,.95,.80)*a*k*(1.-.84*lettered()),1.);}";
const POOL = QUIET + "varying vec2 q;uniform float k;void main(){vec2 p=(q-.5)*2.;p.x+=.12*p.y*p.y;float d=length(p);float a=exp(-d*d*3.4)*(1.-smoothstep(.82,1.,d))+.55*exp(-dot(p+vec2(.22,0.),p+vec2(.22,0.))*13.);gl_FragColor=vec4(vec3(1.,.93,.76)*a*k*(1.-.84*lettered()),1.);}";
const VERT = "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const lerpK = (a, b, t) => a + (b - a) * t;
export function headlamp(scene, cam, quiet) {
  const mk = (geo, frag, o) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, ...quiet }, vertexShader: VERT, fragmentShader: frag, ...o })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const shaft = mk(new THREE.PlaneGeometry(1, 1, 24, 10), SHAFT, { blending: THREE.AdditiveBlending });
  // Multiplies what is already there, so the light shows tarmac and paint instead of fogging them.
  const pool = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), POOL, { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor }); pool.renderOrder = 1; shaft.renderOrder = 3;
  const from = new THREE.Vector3(), to = new THREE.Vector3(), eye = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3(), rest = new THREE.Box3();
  return {
    show(on) { shaft.visible = pool.visible = on; },
    aim(figure, night, wet, snow) {
      const l = figure.parts.lamp?.mesh; if (!l) return; l.geometry.boundingBox ?? l.geometry.computeBoundingBox(); rest.copy(l.geometry.boundingBox).getCenter(from); from.z = rest.max.z; l.updateWorldMatrix(true, false); l.localToWorld(from);
      to.set(from.x + 2.35, .02, from.z); cam.getWorldDirection(eye); side.subVectors(to, from).cross(eye).normalize();
      const a = shaft.geometry.attributes.position, uv = shaft.geometry.attributes.uv; for (let i = 0; i < a.count; i++) { const t = uv.getX(i); p.lerpVectors(from, to, t).addScaledVector(side, (uv.getY(i) - .5) * 2 * (.018 + t * .56)); a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true;
      pool.position.set(to.x + .1, .015, to.z); pool.scale.set(3.3, 1, 1.9); shaft.material.uniforms.k.value = night * (.34 + wet * .20 - snow * .08); pool.material.uniforms.k.value = night * lerpK(1.35, .34, snow); this.show(true);
    },
  };
}
