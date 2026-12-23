import * as THREE from "three";
/* Real cloth and skin for the runners: folds, light from the street around them, and rain soaking in. Shapes and faces are untouched. */
export const REAL = { uEnvT: { value: new THREE.Color(0, 0, 0) }, uSoak: { value: 0 } };
const FOLD = `uniform sampler2D tStreet;vec3 street(vec3 d,float l){return textureLod(tStreet,vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5),l).rgb;}uniform vec3 uEnvT;uniform float uSoak;float hF=0.,wF=0.;
  float crease(vec2 p){float a=vn(p),b=vn(p*2.3+11.);return (1.-abs(2.*a-1.))*.68+(1.-abs(2.*b-1.))*.32;}
  vec3 bump(vec3 n,float h,float k){vec3 p=-vViewPosition,x=dFdx(p),y=dFdy(p);vec3 a=cross(y,n),b=cross(n,x);float d=dot(x,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-k*g);}`;
/** Each value is [height of the folds in rest space, how deep they are in metres]. Folds pull down from the shoulder, bunch at the waist and ring the sleeves. */
const FOLDS = {
  top: ["wF=1.;float loose=arm?.55:mix(1.,.45,smoothstep(.55,.95,ZZ));hF=(arm?crease(vec2(A*9.+vR.z*7.,vR.y*13.-vR.z*8.)):crease(vec2(vR.x*10.+(vR.y-1.1)*5.*sign(vR.z)+uSway*.25,vR.y*8.-abs(vR.x)*15.+vR.z*4.)))*loose;", .017],
  shorts: ["wF=1.;hF=crease(vec2(vR.x*17.+vR.z*9.,vR.y*7.+abs(vR.z)*10.+uSway*.2))*smoothstep(-.35,.35,L);", .015],
  hood: ["wF=1.;hF=crease(vec2(vF.y*1.7,vF.x*4.))*.7;", .010],
  beanie: ["wF=1.;hF=.5+.5*sin(vF.y*44.);", .0016],
  // strands run out from the crown; two widths, so it reads as locks and not as stripes
  hair: ["wF=1.;hF=vn(vec2(vF.y*21.+vF.x*1.2,vF.x*1.1))*.6+vn(vec2(vF.y*63.+vF.x*2.,vF.x*1.7+4.))*.4;", .007],
  body: ["wF=step(.001,distance(col,c0))*(1.-vF.w);hF=arm?crease(vec2(A*11.,vR.z*16.))*.4*wF:0.;", .008],
};
const SKIN = `if(wF<.5&&bodyF>.5){float wrap=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=mix(vec3(1.10,.94,.90),vec3(1.),wrap);reflectedLight.directDiffuse+=reflectedLight.directDiffuse*vec3(.10,.02,.0)*(1.-wrap);}`;
/* Blurred copies of the street photo stand in for the light arriving from each direction. */
const MAPS = "#include <lights_fragment_maps>\n{vec3 up=inverseTransformDirection(geometryNormal,viewMatrix),away=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);irradiance+=PI*street(up,5.8)*uEnvT;radiance+=street(normalize(mix(away,up,material.roughness*material.roughness)),1.+4.8*material.roughness)*uEnvT;}";
/** Edits the runners' shared shader. */
export function cloth(s, sway) {
  Object.assign(s.uniforms, REAL, { uSway: sway });
  const dye = (n) => { const f = FOLDS[n], creased = f && n !== "beanie" && n !== "body"; return `${f ? f[0] : "wF=1.;"}deepF=${f ? f[1].toFixed(4) : "0."};${n === "body" ? "bodyF=1.;" : ""}${creased ? "col*=mix(.72,1.10,smoothstep(.1,.85,hF));" : ""}`; };
  s.fragmentShader = s.fragmentShader.replace(/\/\*fold:(\w+)\*\//g, (_, n) => dye(n)).replace("void main() {", `uniform float uSway;float deepF=0.,bodyF=0.;${FOLD}\nvoid main() {`)
    .replace("diffuseColor.rgb=colU;", "diffuseColor.rgb=mix(colU,pow(colU,vec3(1.12))*.80,uSoak*wF);")
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.36,mix(.34,.42,wF),bodyF),uSoak);")
    .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_SHEEN\nmaterial.sheenColor=mix(material.sheenColor,vec3(.02),wF*bodyF);\n#endif\n")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=bump(normal,hF,deepF);")
    .replace("#include <lights_fragment_maps>", `irradiance*=.52;\n${MAPS}`)
    .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${SKIN}`);
}
