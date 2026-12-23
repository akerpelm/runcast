import * as THREE from "three";
import { rainfall } from "./rain.js"; import { headlamp, QUIET } from "./headlamp.js"; import { canopy } from "./canopy.js"; import { cloth, REAL } from "./cloth.js"; import { litter } from "./litter.js";
import { Figure } from "./figure.js"; import { bodyOf, CAST, dress, gearFor, outfit } from "./cast.js"; import { still, clamp, lerp } from "./util.js"; import { painter } from "./paint.js";
const GONE = Symbol("road removed");
/**
 * The road seen from above, for one hour of the forecast.
 * parts: the page elements it lines up with { stage, bar, kit, clock }. first: the view to open on (RoadView in view.ts).
 * onLive runs once it is ready to be shown; onFail if it can't be.
 */
export function createRoad({ canvas, parts, first, font, onLive, onFail }) {
const { stage, bar } = parts, R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 80);
R.debug.checkShaderErrors = location.search.includes("check"); /* reading errors back stalls every shader; add ?check when changing one */ R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping;
/** Nearly straight down: enough tilt to see faces turn into caps, shoulders and strides, while the ground still maps straight to the page. */
const TILT = .56, CT = Math.cos(TILT), ST = Math.sin(TILT); cam.position.set(0, CT * 30, ST * 30); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
let W = 0, H = 0, dpr = 1, ppm = 100, v = first, small = false;
const sun = new THREE.DirectionalLight("#fff", 3), lamp = new THREE.SpotLight("#ffcb8e", 0, 0, 1.15, .7, 1.1), sky = new THREE.HemisphereLight("#bcd4ff", "#6a5a4a", 1); scene.add(sun, sun.target, lamp, lamp.target, sky);
for (const l of [sun, lamp]) { l.castShadow = true; l.shadow.mapSize.setScalar(innerWidth < 700 ? 1536 : 2048); l.shadow.bias = -.0006; l.shadow.normalBias = .022; }
const paint = [0, 1].map(() => { const c = document.createElement("canvas"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; }); let front = 0;
const G = { tA: { value: paint[0].t }, tB: { value: paint[1].t }, uMix: { value: 1 }, uWet: { value: 0 }, uSnow: { value: 0 }, uT: { value: 0 }, uCloud: { value: 0 }, uSky: { value: new THREE.Color("#9ab") }, uSize: { value: new THREE.Vector2(1, 1) }, uTracks: { value: 0 }, uGlow: { value: .2 }, tR: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, tCan: { value: null }, uCMin: { value: new THREE.Vector2() }, uCSize: { value: new THREE.Vector2(1, 1) }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uVI: { value: cam.matrixWorld }, uFeet: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uNight: { value: 0 }, uFeetN: { value: 0 }, uBreeze: { value: new THREE.Vector2(0, 0) }, uSoft: { value: 0 }, quiet: { value: [new THREE.Vector4(), new THREE.Vector4()] }, feather: { value: 1 }, uShw: { value: new THREE.Vector4(1, 1, .01, .1) } };
/* Photo-scanned surfaces from Poly Haven (CC0): "Asphalt 02", "Asphalt 04", "Snow 02". */
const loading = [], tex = (key, file, color) => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; G[key] = { value: t }; const im = new Image(); im.src = `/road/${file}.webp`; loading.push(im.decode().then(() => { t.image = im; t.needsUpdate = true; })); };
tex("tCol", "asphalt_02_diffuse", true); tex("tNor", "asphalt_02_nor_gl"); tex("tHgt", "asphalt_02_displacement"); tex("tCol2", "asphalt_04_diffuse", true); tex("tHgt2", "asphalt_04_displacement"); tex("tSnN", "snow_02_nor_gl"); tex("tSnH", "snow_02_displacement");
/* "Urban Street 01" by Andreas Mischok, Poly Haven (CC0): tDome is the street seen straight up, for puddles; the panorama lights the runners. */
tex("tDome", "street_dome", true); tex("tStreet", "street_env", true); G.tStreet.value.wrapT = THREE.ClampToEdgeWrapping; REAL.tStreet = G.tStreet;
/* Leaf light falls on runners as well as the road, so every lit material asks the canopy how much sun gets through. */
const CANOPY = "uniform sampler2D tCan;uniform vec2 uCMin,uCSize;uniform vec3 uSunD;uniform mat4 uVI;uniform float uSoft;uniform vec2 uBreeze;float leafLight(vec3 w){vec2 q=w.xz-uSunD.xz/uSunD.y*w.y;float bt=uBreeze.x;q+=uBreeze.y*(vec2(sin(bt*1.15+q.x*.55+q.y*.3),cos(bt*.93+q.y*.6))*.055+vec2(sin(bt*2.7+q.x*4.1+q.y*2.3),cos(bt*3.1+q.y*4.7-q.x*1.9))*.012+vec2(sin(bt*4.3+q.y*11.),cos(bt*3.7+q.x*12.))*.004);vec2 g=(q-uCMin)/uCSize;float t=any(lessThan(g,vec2(0.)))||any(greaterThan(g,vec2(1.)))?1.:texture2D(tCan,g).r;return mix(t,.74,uSoft*.9);}";
const LIT = THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n directLight.color*=leafLight((uVI*vec4(-vViewPosition,1.)).xyz);");
/* Shadows sharpen towards the shoe and soften towards the head, because the sun is a disc, a lamp is a globe and cloud spreads the light. The road measures how far away the thing blocking the light is, then blurs by that distance. */
const SOFT = `uniform vec4 uShw;
  float shiftZ(float z,float t,bool lampOn){if(!lampOn)return z-t*uShw.y;float n=.5,f=500.,d=n*f/(f-z*(f-n));return f/(f-n)-n*f/((f-n)*max(d-t,n));}
  float softShadow(sampler2DShadow map,float strength,float bias,vec4 c,bool lampOn){c.xyz/=c.w;c.z+=bias;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.)return 1.;
    float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2,D=lampOn?.5*500./(500.-c.z*499.5):1.,perM=lampOn?1./(4.47*D):uShw.x,wide=lampOn?.16:min(.42,uShw.z*4.+.02);
    float f0=0.;for(int i=0;i<8;i++)f0+=1.-texture(map,vec3(c.xy+vogelDiskSample(i,8,phi)*wide*perM,c.z));if(f0<.01)return 1.;
    float far=0.,z1=shiftZ(c.z,.3,lampOn),z2=shiftZ(c.z,.7,lampOn),z3=shiftZ(c.z,1.2,lampOn),z4=shiftZ(c.z,2.,lampOn),z5=shiftZ(c.z,3.2,lampOn);
    for(int i=0;i<8;i++){vec2 q=c.xy+vogelDiskSample(i,8,phi)*wide*perM;far+=(1.-texture(map,vec3(q,z1)))*.3+(1.-texture(map,vec3(q,z2)))*.4+(1.-texture(map,vec3(q,z3)))*.5+(1.-texture(map,vec3(q,z4)))*.8+(1.-texture(map,vec3(q,z5)))*1.2;}
    float gap=far/f0+.08,r=(lampOn?.14*gap/max(D-gap,1.):uShw.z*gap)+.004,lit=0.;r=min(r,wide);for(int i=0;i<16;i++)lit+=texture(map,vec3(c.xy+vogelDiskSample(i,16,phi)*r*perM,c.z));
    return mix(1.,lit/16.,strength);}
  float selfShadow(sampler2DShadow map,float strength,float bias,vec4 c,bool lampOn){c.xyz/=c.w;c.z+=bias;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.)))||c.z>1.)return 1.;float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2,D=lampOn?.5*500./(500.-c.z*499.5):1.,r=lampOn?.03/(4.47*D):.013*uShw.x,lit=0.;for(int i=0;i<7;i++)lit+=texture(map,vec3(c.xy+vogelDiskSample(i,7,phi)*r,c.z));return mix(1.,lit/7.,strength);}`;
const SOFT_LIT = LIT.replace("getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )", "dot(directLight.color,vec3(1.))<.004?1.:softShadow( directionalShadowMap[ i ], directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ], false )").replace("getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] )", "dot(directLight.color,vec3(1.))<.004?1.:softShadow( spotShadowMap[ i ], spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, vSpotLightCoord[ i ], true )");
const sway = { value: 0 };
const dapple = (m) => { if (m.userData.dapple) return; m.userData.dapple = 1; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), piece = m.userData.piece; if (piece) { if (piece === "body") { m.sheen = .35; m.sheenColor.set("#ff9c80"); m.sheenRoughness = .5; } } m.onBeforeCompile = (s, r) => { was.call(m, s, r); if (piece) { cloth(s, sway); s.fragmentShader = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n" + SOFT); } for (const k of ["tCan", "uCMin", "uCSize", "uSunD", "uVI", "uSoft", "uShw", "uBreeze"]) s.uniforms[k] = G[k]; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + CANOPY).replace("#include <lights_fragment_begin>", piece ? SOFT_LIT.replaceAll("softShadow(", "selfShadow(") : LIT); }; m.customProgramCacheKey = () => (key?.() ?? "") + "dapple"; m.needsUpdate = true; };
/* Everything a puddle can mirror: runners, trees and the street lamp. Drawn once more upside down, only when it is wet. */
const world = new THREE.Group(); scene.add(world); const mirror = new THREE.WebGLRenderTarget(4, 4, { samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); /* Marked as a display surface so three.js gives it the same finished colours as the screen. Every runner shader then serves both, instead of compiling twice. */ mirror.isXRRenderTarget = true; mirror.texture.colorSpace = THREE.SRGBColorSpace; mirror.texture.internalFormat = "RGBA8"; G.tR.value = mirror.texture;
const bulb = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.9) })); bulb.visible = false; world.add(bulb);
const NOISE = "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.25+vn(p*4.3+3.)*.125+vn(p*8.7)*.0625;}";
const groundMat = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 1 });
/* The road's surface (grain, cracks, paint, puddle shapes, snow) only changes with the hour, so it is drawn once into three saved pictures the size of the screen. Every frame then only lights them. */
const HEAD = `varying vec2 vP;uniform sampler2D tA,tB;uniform float uMix,uWet,uSnow,uT,uCloud,uTracks;uniform vec3 uSky;uniform vec2 uSize;uniform float uGlow;uniform sampler2D tR,tCol,tNor,tHgt,tCol2,tHgt2,tSnN,tSnH;uniform vec2 uRes;uniform vec4 uFeet[24];uniform float uNight;uniform sampler2D tDome;${QUIET}${CANOPY}${NOISE}
      // Hex tiling: three overlapping patches of the scan, each from a random spot in its unbroken middle, so no repeat and no crack ever shows. Cracks are added separately, where we want them.
      vec2 hA,hB,hC,gx,gy;vec3 hW;const float HX=.2;
      vec2 spot(vec2 i,vec2 uv){return vec2(.375,h21(i+3.7)*7.)+uv-vec2(i.x+.5*i.y,.8660254*i.y)*HX;}
      void patches(vec2 uv){gx=dFdx(uv);gy=dFdy(uv);vec2 st=vec2(uv.x-.5773503*uv.y,1.1547005*uv.y)/HX,i=floor(st),f=fract(st);float z=1.-f.x-f.y;if(z>0.){hW=vec3(z,f.y,f.x);hA=spot(i,uv);hB=spot(i+vec2(0,1),uv);hC=spot(i+vec2(1,0),uv);}else{hW=vec3(-z,1.-f.y,1.-f.x);hA=spot(i+1.,uv);hB=spot(i+vec2(1,0),uv);hC=spot(i+vec2(0,1),uv);}hW=pow(hW,vec3(5.));hW/=hW.x+hW.y+hW.z;}
      vec3 scan(sampler2D t){return textureGrad(t,hA,gx,gy).rgb*hW.x+textureGrad(t,hB,gx,gy).rgb*hW.y+textureGrad(t,hC,gx,gy).rgb*hW.z;}
      vec3 nrmG=vec3(0.,1.,0.);float aoG=1.;
      // shoe prints: two rows a stride apart, each a sole and a heel
      float sole(vec2 q){float a=length((q-vec2(.045,0.))*vec2(1.,1.9))-.085,b=length((q+vec2(.085,0.))*vec2(1.,1.45))-.045;return min(a,b);}
      float prints(vec2 p){float d=1.;for(int k=0;k<6;k++){float fk=float(k),z=(fk-2.4)*.78+.3*sin(fk*5.1);float dir=1.,st=.98+.13*sin(fk*3.7);float x=p.x/st+fk*.37;float c=floor(x);float side=mod(c,2.)*2.-1.;vec2 q=vec2((fract(x)-.5)*st+(h21(vec2(c,fk))-.5)*.16,p.y-z-side*.075-(h21(vec2(c,fk+9.))-.5)*.10);float an=(h21(vec2(c,fk+4.))-.5)*.3;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;d=min(d,sole(q));}return d;}
      // expanding rings where drops land, as a surface slope
      vec2 rings(vec2 p){vec2 s=vec2(0.);for(int k=0;k<4;k++){float z=2.1+float(k)*1.15;vec2 q=p*z+float(k)*vec2(3.7,9.1);vec2 c=floor(q),f=fract(q)-.5;float h=h21(c+float(k)*13.);float T=uT*(1.0+h*.7)+h*7.,t=fract(T),n=floor(T);if(h21(c+n*1.7)>uWet)continue;vec2 o=(vec2(h21(c+n+2.),h21(c+n+5.))-.5)*.5;vec2 e=f-o;float d=length(e)+1e-4,w=d-t*.42;s+=e/d*sin(w*62.)*exp(-w*w*420.)*(1.-t)*(1.-t)*smoothstep(.5,.4,max(abs(f.x),abs(f.y)));}return s;}
      vec4 seen(vec2 k,float l){vec4 m=textureLod(tR,k,l);m.rgb=pow(m.rgb,vec3(2.2));m.rgb*=1.+2.6*smoothstep(.9,1.,min(m.r,m.g));return m;}
      vec3 heaven(vec2 p,float blur){vec3 d=normalize(vec3(p.x/7.5,1.,p.y/7.5-.627));float th=acos(clamp(d.y,0.,1.))/1.5708;vec2 q=normalize(d.xz+1e-5)*th*.5;vec3 c=texture2D(tDome,vec2(.5+q.x,.5-q.y),blur).rgb;float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,.52)*mix(.72,1.,smoothstep(.1,.6,l));vec3 k=mix(uSky,vec3(dot(uSky,vec3(.3,.55,.15))),.7);return c*k*mix(1.12,.5,uNight);}
      vec2 slope=vec2(0.);float depthF=0.;\nfloat grain(vec2 p){return h21(floor(p*150.))*.55+vn(p*70.)*.45;}float cleanF=0.,puddleF=0.,snowF=0.,paintF=0.,g0=0.;`;
const surface = new THREE.WebGLRenderTarget(4, 4, { count: 3, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); ["tB0", "tB1", "tB2"].forEach((k, i) => { G[k] = { value: surface.textures[i] }; });
const bakeCam = new THREE.Camera(), bakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: G, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vP;uniform vec2 uSize;void main(){vP=position.xy*vec2(.5,-.5)*uSize;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;\n${HEAD}\nvoid main(){
      vec2 uv=vec2(vP.x/uSize.x+.5,.5-vP.y/uSize.y);
      vec2 su0=vec2(vP.y,vP.x)/3.;patches(su0);
      vec3 a2=scan(tCol),nT=scan(tNor)*2.-1.;vec2 su4=vP/4.+.37;vec3 a4=texture2D(tCol2,su4).rgb;float h4=texture2D(tHgt2,su4).r;
      float big=fbm(vP*.38+4.),mid=fbm(vP*1.7);float worn=smoothstep(.34,.66,big+.12*(mid-.5));float g=clamp(dot(a2,vec3(.33))*5.,0.,1.);g0=g;
      vec3 asphalt=mix(a2*vec3(1.02,1.,1.03)*1.12,a4*.60*(.55+.75*g),worn*.62);asphalt*=.86+.28*mid;vec2 cuv=vec2(vP.y,vP.x)/3.+vec2(.21,.4);vec3 cT=texture2D(tCol,cuv).rgb;float cB=smoothstep(.50,.60,vn(vP*vec2(.33,.5)+21.));float cK=cB*smoothstep(.055,.018,dot(textureLod(tCol,cuv,2.).rgb,vec3(.33)));asphalt=mix(asphalt,cT*.8,cK);vec3 cN=texture2D(tNor,cuv).xyz*2.-1.;nT=mix(nT,cN,cK);nrmG=normalize(vec3(nT.y*1.6,nT.z,nT.x*1.6));
      vec2 fray=nrmG.xz*.0011;vec4 pa=texture2D(tA,uv+fray),pb=texture2D(tB,uv+fray);float n=vn(vP*9.)*.6+vn(vP*31.)*.4;float m=smoothstep(n-.12,n+.12,uMix*1.24-.12);vec4 p=mix(pa,pb,m);
      // paint sits on the stones: it is scuffed off the pale tops, never reaches the deepest cracks, and keeps the road's relief
      vec3 ink=p.rgb/max(p.a,.001);float clean=max(smoothstep(.955,.985,ink.b),step(dot(ink,vec3(.33)),.02))*smoothstep(.90,.99,p.a);float crack=cK;float scuff=smoothstep(.42,.78,vn(vP*2.1+9.)*.55+vn(vP*7.)*.25+g*.42);float hole=smoothstep(.55,.95,vn(vP*55.)*.6+g*.55);paintF=p.a*mix((1.-crack*.8)*(1.-scuff*.30)*(1.-hole*.20),1.,clean);{float dk=dot(ink,vec3(.33));paintF*=1.-step(.02,dk)*step(dk,.08);}cleanF=clean*step(.03,dot(ink,vec3(.33)));
      vec3 pcol=ink*mix(.80,1.,clean)*(.74+.34*smoothstep(.0,.7,g))*(.92+.12*mid);vec3 col=mix(asphalt,pcol,paintF);
      float pool=fbm(vP*vec2(.50,.72)+vec2(1.7,8.))+(.5-h4)*.10+(.35-g)*.022-.16*smoothstep(.02,.45,mix(textureLod(tA,uv,5.5).a,textureLod(tB,uv,5.5).a,m));depthF=uWet*smoothstep(.55,.70,pool);puddleF=uWet*smoothstep(.548,.558,pool);float damp=uWet*smoothstep(.38,.53,pool);
      vec3 soaked=pow(col,vec3(1.18))*mix(vec3(.60,.61,.64),vec3(.44,.46,.50),uNight);col=mix(col,soaked,uWet*mix(.72+.28*damp,.5,paintF));col*=mix(vec3(1.),vec3(.46,.50,.50),depthF*(1.-paintF*.5));col*=1.-.22*uWet*smoothstep(.50,.548,pool)*(1.-puddleF)*(1.-paintF);
      col*=1.-.55*uNight*lettered()*(1.-paintF); // fresh tar under small lettering, so it reads under a street lamp
      if(uSnow>.01){vec2 us=vP/2.4;vec3 sn=texture2D(tSnN,us).xyz*2.-1.;float sh=texture2D(tSnH,us).r;float trod=smoothstep(.62,.30,abs(vP.y-.2)/2.6+.35*(fbm(vP*.9)-.4));float fd=prints(vP),e=.004;float inP=smoothstep(.008,-.010,fd),rim=smoothstep(.034,.004,fd)*(1.-inP);vec2 fg=vec2(prints(vP+vec2(e,0.))-fd,prints(vP+vec2(0.,e))-fd)/e;float wall=smoothstep(.016,.0,abs(fd));
        float depthS=sh*.45+fbm(vP*1.5)*.7-trod*.16-inP*.13;snowF=uSnow*smoothstep(.20,.42,depthS+.12*g);float near=0.;vec2 gs=vec2(0.);for(int k=0;k<10;k++){float a=float(k)*.6283+vn(vP*4.)*2.;float rr=(k%2==0?.10:.05);vec2 o=vec2(cos(a),sin(a));vec2 q=uv+vec2(o.x,-o.y)*rr/uSize+((vec2(vn(vP*1.7),vn(vP*1.7+30.))-.5)*.24+(vec2(vn(vP*6.),vn(vP*6.+30.))-.5)*.12)/uSize;float al=mix(texture2D(tA,q).a,texture2D(tB,q).a,m);near+=al*.1;gs+=o*al*.2;}
        float bare=smoothstep(.20,.36,near+(vn(vP*13.)-.5)*.26+(vn(vP*38.)-.5)*.2);float bank=smoothstep(.02,.35,near)*(1.-bare);snowF=max(snowF,uSnow*bank)*(1.-bare);snowF=max(snowF,uSnow*bare*(1.-paintF)*smoothstep(.62,.80,vn(vP*6.)*.5+vn(vP*47.)*.35+(.5-g)*.35)*.75);vec3 white=vec3(.84,.87,.92)*(.93+.10*vn(vP*60.));white=mix(white,vec3(.60,.65,.73),inP*.55);white=mix(white,white*vec3(.80,.81,.82),trod*.35*vn(vP*5.));
        col=mix(col*mix(1.,.62,uSnow),white,snowF);nrmG=normalize(mix(nrmG,vec3(sn.x*1.5+fg.x*wall*.55+gs.x*bank*1.5,1.,-sn.y*1.5+fg.y*wall*.55+gs.y*bank*1.5),snowF));}

      o0=vec4(sqrt(clamp(col,0.,1.)),paintF);o1=vec4(nrmG.xz*.5+.5,g0,cleanF);o2=vec4(puddleF,depthF,snowF,1.);}` })), bakeScene = new THREE.Scene(); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh);
let stale = false, painted = 0, baked = "";
function bake() { const key = [G.uMix.value, now.wet, now.snow, now.night].map((x) => x.toFixed(2)) + "|" + painted + "|" + surface.width + "|" + W; if (key === baked) return; baked = key; R.setRenderTarget(surface); R.render(bakeScene, bakeCam); R.setRenderTarget(null); }
groundMat.onBeforeCompile = (s) => { Object.assign(s.uniforms, G);
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position.xz;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${HEAD}\nuniform sampler2D tB0,tB1,tB2;uniform int uFeetN;`)
    .replace("#include <color_fragment>", `ivec2 px=ivec2(gl_FragCoord.xy);vec4 b0=texelFetch(tB0,px,0),b1=texelFetch(tB1,px,0),b2=texelFetch(tB2,px,0);vec3 col=b0.rgb*b0.rgb;paintF=b0.a;{vec2 n=b1.xy*2.-1.;nrmG=vec3(n.x,sqrt(max(.01,1.-dot(n,n))),n.y);}g0=b1.z;cleanF=b1.w;puddleF=b2.x;depthF=b2.y;snowF=b2.z;if(uWet>.02)slope=rings(vP)+(vec2(vn(vP*3.+uT*.9),vn(vP*3.+8.-uT*.8))-.5)*.10;
      for(int i=0;i<uFeetN;i++){vec4 f=uFeet[i];vec2 d=(vP-f.xy)*vec2(1.,1.5);float r=f.w+f.z*.9;aoG*=1.-.72*exp(-dot(d,d)/(r*r))*(f.w*f.w)/(r*r);}
      float cl=uCloud*smoothstep(.45,.75,fbm(vP*.12+vec2(uT*.05,uT*.012)));col*=1.-.38*cl;
      diffuseColor.rgb=col;`).replace("#include <opaque_fragment>",`outgoingLight+=diffuseColor.rgb*paintF*uGlow*(.75+.25*uSky)+paintF*cleanF*vec3(.92,.94,1.)*.42;
      if(uWet>.02){vec2 su=gl_FragCoord.xy/uRes;vec2 k=su+slope*vec2(.011,.017);vec4 m=seen(k,0.);vec3 water=heaven(vP+slope*1.1,0.)*(1.-m.a)+m.rgb;float lift=puddleF*mix(.34,.52,smoothstep(0.,.6,depthF))*(1.+.35*uNight)*(1.-paintF*.85);outgoingLight=mix(outgoingLight,m.rgb,m.a*puddleF*.26*(1.-paintF*.6));
        outgoingLight=outgoingLight*(1.-lift)+water*lift*1.25;outgoingLight+=uSky*puddleF*max(0.,dot(slope,vec2(-.5,-.85)))*.30*(1.-paintF*.8);
        // damp tarmac smears the same reflection through its grain
        vec4 b=vec4(0.);float jt=h21(floor(vP*150.))-.5;for(int i=0;i<4;i++)b+=seen(su+vec2(jt*.006,(float(i)-1.5+jt)*.019),2.5);b*=.25;outgoingLight+=(b.rgb*.26+heaven(vP,4.5)*.075*(1.-b.a)*(.15+1.3*g0*g0))*uWet*(1.-puddleF)*(1.-paintF*.5);}\n      {float tar=uNight*uWet*lettered()*(1.-paintF);outgoingLight*=1.-.78*tar;outgoingLight*=mix(1.,min(1.,.06/max(1e-4,dot(outgoingLight,vec3(.2126,.7152,.0722)))),tar);} // and no lamp glare off wet road there: a share off it all, then a cap, as puddle edges shine far past white\n#include <opaque_fragment>`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.93,.42,uWet);roughnessFactor=mix(roughnessFactor,.72,paintF*.5);roughnessFactor=mix(roughnessFactor,.09,puddleF);roughnessFactor=mix(roughnessFactor,.9,snowF);")
    .replace("#include <normal_fragment_maps>", "{vec3 nw=mix(nrmG,vec3(0.,1.,0.),puddleF*(1.-snowF)*.93);nw=normalize(mix(nw,vec3(0.,1.,0.),paintF*.35));nw=normalize(nw+vec3(slope.x,0.,slope.y)*puddleF*.55);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}")
    .replace("#include <lights_pars_begin>", "#include <lights_pars_begin>").replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n" + SOFT).replace("#include <lights_fragment_begin>", SOFT_LIT).replace("#include <aomap_fragment>", "{float t=leafLight(vec3(vP.x,0.,vP.y));reflectedLight.indirectDiffuse*=aoG*mix(.74,1.,t);reflectedLight.directDiffuse*=mix(1.,aoG,.35);}"); };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), groundMat); ground.receiveShadow = true; scene.add(ground);

const leaves = canopy(R, innerWidth < 760); G.tCan.value = leaves.texture; const debris = litter(scene, loading); dapple(debris.mat);
const crowd = CAST.map((who, i) => { const f = new Figure(bodyOf(who), { style: "soft", shadow: true, rim: .1, one: true }); f.root.rotation.y = Math.PI / 2; f.root.visible = false; world.add(f.root);
  const beam = headlamp(scene, cam, { quiet: G.quiet, feather: G.feather });
  return { who, f, beam, foot: -1, phase: (i * .37) % 1, x: 0, lane: ((i * 5) % 12) / 11, on: false }; });
const rain = rainfall(scene, TILT);
const COUNT = [10, 7, 4, 2, 0], secs = (t) => { const m = t.match(/\d+:\d\d/g); const s = m.map((x) => +x.split(":")[0] * 60 + +x.split(":")[1]); return s.reduce((a, b) => a + b) / s.length; };
/** Weather slows everyone by the share it slows you, and a harder workout lifts the whole road. */
const pace = (who) => { const p = v.paces.find((x) => x.on), easy = v.paces[0], per = v.unit.includes("km") ? 1000 : 1609.34, base = p.base ? secs(p.base) : 510, adj = p.adjusted ? secs(p.adjusted) : base; return 1609.34 / (who.pace * (adj / base) * (easy.base && p.base ? secs(p.base) / secs(easy.base) : 1)); };

const { layout, drawPaint, lettered } = painter(parts, font, () => ({ v, small, W, H, dpr, snow: G.uSnow.value > .4 || target().snow }));
function repaint(instant) { if (!W) return; painted++; front ^= 1; const p = paint[front]; drawPaint(p.c); lettered().forEach((b, i) => G.quiet.value[i].set(b.x, H - b.y - b.h, b.x + b.w, H - b.y).multiplyScalar(dpr)); G.feather.value = (small ? 44 : 110) * dpr; p.t.dispose(); p.t.needsUpdate = true; G.tA.value = paint[front ^ 1].t; G.tB.value = p.t; G.uMix.value = instant || still ? 1 : 0; }

const col = (h) => new THREE.Color(h), LIGHT = [[-.3, "#8fa8ff", "#5468c4", "#2c2c50", .5, 2.1], [-.1, "#a9a4ff", "#6f78d6", "#40386a", 1.0, 2.4], [-.01, "#ff9a78", "#8f94e6", "#6a5272", 4.2, 2.9], [.09, "#ffa05a", "#8ea6f2", "#7a625e", 8.2, 2.4], [.3, "#ffd09a", "#9dbdf8", "#8a7a6a", 8.6, 2.5], [.8, "#fff1dc", "#b4d0fa", "#948c7c", 8.4, 2.7], [1.6, "#fffaf0", "#bfd8fa", "#968f80", 8.6, 2.8]];
const now = { a: null }, target = () => { const a = v.sun.alt; let i = 0; while (i < LIGHT.length - 2 && LIGHT[i + 1][0] < a) i++; const A = LIGHT[i], B = LIGHT[i + 1], t = clamp((a - A[0]) / (B[0] - A[0])), cover = clamp((v.raw.cloudCover - 45) / 55) * .8 + (v.raw.precipitation > 0 ? .15 : 0), mixc = (k) => col(A[k]).lerp(col(B[k]), t), day = v.sunrise + (v.sunset - v.sunrise) / 2, swing = clamp((v.hourIndex + .5 - day) / Math.max(3, (v.sunset - v.sunrise) / 2), -1, 1), night = clamp((.0 - a) / .1);
  return { sun: mixc(1).lerp(col("#e4e8ee"), cover * .9), sky: mixc(2).lerp(col("#aeb9c8").multiplyScalar(lerp(1, .32, night)), cover * .75), gnd: mixc(3).lerp(col("#77777a").multiplyScalar(lerp(1, .3, night)), cover * .85), si: lerp(A[4], B[4], t) * (1 - cover * .62) * (v.raw.precipitation > 0 && !(v.raw.snowfall > 0) ? .5 : 1), hi: lerp(A[5], B[5], t) * (1 + cover * .9 * (1 - night)), night, len: clamp(1 / Math.tan(Math.max(.02, a)), .25, 2.7), dir: swing * .95, wet: v.raw.snowfall > 0 ? 0 : clamp(v.raw.precipitation * 5 + (v.raw.precipitation > 0 ? .45 : 0)), snow: v.snow ? 1 : 0, soft: clamp((v.raw.cloudCover - 55) / 40), cloud: v.raw.cloudCover > 15 && v.raw.cloudCover < 80 && a > .05 ? .8 : 0 }; };
function applyLight(e) {
  const T = target(); if (!now.a) { Object.assign(now, T); now.a = 1; } else { for (const k in T) now[k] = T[k].isColor ? now[k].lerp(T[k], e) : lerp(now[k], T[k], e); }
  sun.color.copy(now.sun); sun.intensity = now.si; sky.color.copy(now.sky).lerp(new THREE.Color().setScalar((now.sky.r + now.sky.g + now.sky.b) / 3), .66 * (1 - now.night)); sky.groundColor.copy(now.gnd); sky.intensity = now.hi; const L = now.len, d = new THREE.Vector3(-Math.sin(now.dir) * L, 1, -Math.cos(now.dir) * L).normalize().multiplyScalar(22); sun.position.copy(d);
  lamp.intensity = now.night * (92 - now.wet * 34); lamp.shadow.autoUpdate = now.night > .02; sun.shadow.autoUpdate = now.si > .3 && now.night < .98; lamp.visible = true; lamp.position.set(small ? -.6 : -1.2, 6.2, small ? -5.4 : -5.2); lamp.target.position.set(small ? .4 : 1.2, 0, 1.4);
  G.uSoft.value = now.soft * (1 - now.night); G.uShw.value.z = lerp(.0085, .11, now.soft); REAL.uSoak.value = now.wet; REAL.uEnvT.value.copy(sky.color).multiplyScalar(now.hi * lerp(.34, .16, now.night)); G.uWet.value = now.wet; G.uSnow.value = now.snow; G.uCloud.value = now.cloud; G.uGlow.value = lerp(.07, .42, now.night); G.uSky.value.copy(now.sky).multiplyScalar(1 - now.night * .5); const leafy = v.raw.temperature > 55; leaves.leaves.visible = leafy; debris.mesh.visible = now.snow < .5; debris.mat.color.setRGB(.58, .68, .80).multiplyScalar(lerp(1, .5, now.wet)); debris.mat.roughness = lerp(.85, .4, now.wet); G.uNight.value = now.night; G.uSunD.value.copy(d).normalize(); const w = W / ppm, h = H / ppm / CT; leaves.place(small ? [[w * .15, -h * .30, 1.5], [w * .62, h * .02, 1.6], [-w * .75, h * .22, 1.5]] : [[w * .02, -h * .34, 1.9], [w * .47, -h * .06, 2.1], [-w * .58, h * .22, 1.9]], G.uSunD.value, -h / 2); R.toneMappingExposure = lerp(1, 1.15, now.night);
}
function resize(same) {
  W = stage.clientWidth; H = stage.clientHeight; small = W < 760; dpr = Math.min(devicePixelRatio || 1, 2) * sharp; R.setPixelRatio(dpr); R.setSize(W, H, false); G.uRes.value.set(W * dpr, H * dpr); surface.setSize(canvas.width, canvas.height); mirror.setSize(Math.ceil(W * dpr * .45), Math.ceil(H * dpr * .45)); ppm = small ? 82 : clamp(W / 12.6, 88, 150); const w = W / ppm, h = H / ppm; cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix();
  ground.geometry.dispose(); ground.geometry = new THREE.PlaneGeometry(w + .02, h / CT + .02).rotateX(-Math.PI / 2); G.uSize.value.set(w, h / CT); const s = sun.shadow.camera, q = Math.max(w, h / CT) / 2 + 2.4; s.left = -q; s.right = q; s.top = q; s.bottom = -q; s.near = 1; s.far = 60; s.updateProjectionMatrix(); G.uShw.value.x = 1 / (2 * q); G.uShw.value.y = 1 / 59;
  G.uCMin.value.set(-w / 2 - 2, -h / CT / 2 - 2); G.uCSize.value.set(w + 4, h / CT + 4); leaves.U.uMin.value.copy(G.uCMin.value); leaves.U.uSize.value.copy(G.uCSize.value); { const L = layout(), r = ({ x, y, w: a, h: b }, m) => [x / ppm - w / 2 - m, (y / ppm - h / 2) / CT - m, (x + a) / ppm - w / 2 + m, ((y + b) / ppm - h / 2) / CT + m]; debris.scatter(w, h / CT, [r(L.clock, 0), r(L.kit, 0), r(L.bar, .05)], small ? 22 : 60); } if (!same) seat(true); repaint(true);
}
const span = () => W / ppm / 2 + 1.7;
/** Lanes run between the header and the crossing, so nobody ever crosses the words you need to read. */
function laneZ(k) { const top = (small ? 120 : 150) - H / 2, bot = bar.offsetTop + (small ? 60 : 84) - H / 2; return lerp(top, bot, k) / ppm / CT + .75; }
function seat(all) { const want = Math.round(COUNT[v.hours[v.hourIndex].band] * (small ? .75 : 1)); crowd.forEach((c, i) => { const rank = (i * 7) % 12, on = rank < want; if (all && on && !c.on) c.x = lerp(-.95, .95, ((rank * 5 + 2) % Math.max(want, 1)) / Math.max(want, 1) + .08) * span(); c.on = on; }); }
canvas.runners = () => crowd.filter((c) => c.f.root.visible && Math.abs(c.x) < W / ppm / 2 - .8).map((c) => ({ who: c.who.name ?? c.who.id, x: c.x * ppm + W / 2, y: c.f.root.position.z * CT * ppm + H / 2 })); // for the picture checks
const P3 = new THREE.Vector3();
function reflect() {
  const hidden = scene.children.filter((o) => o !== world && !o.isLight && o.visible); hidden.forEach((o) => { o.visible = false; }); world.scale.y = -1; bulb.visible = now.night > .1; bulb.position.copy(lamp.position); R.shadowMap.autoUpdate = false;
  R.setClearColor("#000", 0); R.setRenderTarget(mirror); R.clear(); R.render(scene, cam); R.setRenderTarget(null); world.scale.y = 1; bulb.visible = false; R.shadowMap.autoUpdate = true; hidden.forEach((o) => { o.visible = true; });
}
let gearKey = "", last = 0, was = 0, time = 0;
function dressAll() { const g = gearFor(v), k = JSON.stringify(g); if (k === gearKey) return; gearKey = k; for (const c of crowd) { c.gear = dress(g, c.who); c.f.wear(outfit(c.gear, c.who)); c.f.root.traverse((o) => { if (o.isMesh) dapple(o.material); }); } }
/** If this device can't keep up, draw fewer pixels; if that didn't help, the limit is elsewhere, so put them back. */
let sharp = 1, pace60 = { n: 0, ms: 0, before: 0, done: false };
function keepUp(ms) {
  const p = pace60; if (p.done || still || ms > 250 || !live) return; p.ms += ms; if (++p.n < 90) return; const avg = p.ms / p.n; p.n = p.ms = 0;
  if (p.before && avg > p.before * .9) { sharp = p.was; p.done = true; resize(true); canvas.dataset.sharp = sharp.toFixed(1); return; }
  if (avg < 18.5 || sharp <= .7) { p.before = 0; return; } p.before = avg; p.was = sharp; sharp = Math.max(.7, sharp - .15); resize(true); canvas.dataset.sharp = sharp.toFixed(1);
}
let onScreen = true, asleep = false; const looker = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && asleep) { asleep = false; requestAnimationFrame(frame); } }); looker.observe(stage);
let live = false, late = false, gone = false, watcher = null; const tick = () => new Promise((go, stop) => requestAnimationFrame((t) => gone ? stop(GONE) : go(t)));
function frame(t) {
  if (gone) return;
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; time += dt; G.uT.value = time; const wall = Math.min(.1, (t - was) / 1000 || 0); keepUp(t - was); was = t; applyLight(still ? 1 : 1 - Math.exp(-wall * 13)); G.uMix.value = Math.min(1, G.uMix.value + wall * 7); const S = span(); sway.value = time * 5;
  for (const c of crowd) { const sp = pace(c.who), here = Math.abs(c.x) < S; if (!still) { if (here || c.on) c.x += sp * dt; if (c.x > S) { if (c.on) { c.x = -S - ((c.lane * 7) % 1) * 1.6; } else c.x = S + .01; } } const vis = Math.abs(c.x) < S && (c.on || !still && c.f.root.visible); c.f.root.visible = vis; c.beam.show(false); if (!vis) { if (!c.on) c.x = -S - .01 - c.lane * 2; continue; }
    if (!still) c.phase = (c.phase + dt * c.g?.rate || c.phase) % 1; c.f.root.position.set(c.x, 0, laneZ(c.lane)); c.f.shared.uFlow.value = .006 + v.raw.windSpeed * .0006; c.g = c.f.run(c.phase, sp / c.who.tall); const step = Math.floor(c.phase * 2); if (step !== c.foot) { if (world.visible && c.foot >= 0 && now.wet > .25 && !still) rain.kick(c.f.b[step ? "footR" : "footL"].getWorldPosition(P3), sp, time); c.foot = step; }
    if (world.visible && c.gear.lamp && now.night > .08) c.beam.aim(c.f, now.night, now.wet, now.snow); }
  const w = W / ppm, h = H / ppm / CT; rain.update(time, now.wet, v.raw.windSpeed, w, h, G.uSky.value, now.night);
  let nf = 0; for (const c of crowd) { if (!c.f.root.visible || !world.visible) continue; for (const k of ["footL", "footR"]) { if (nf < 24) { const b = c.f.b[k].getWorldPosition(P3); G.uFeet.value[nf++].set(b.x + .05, b.z, Math.max(0, b.y - .09), .13); } } } G.uFeetN.value = nf;
  if (stale) { stale = false; repaint(false); } G.uBreeze.value.set(time, .35 + v.raw.windSpeed * .06); if (now.night < .97) leaves.render(still); bake();
  if (now.wet > .02) reflect(); R.render(scene, cam); if (!still) { if (onScreen) requestAnimationFrame(frame); else asleep = true; }
}
/** Everything is made ready behind the painted first picture, then the living road fades in, so it never appears half finished and never stops to load. */
async function start() {
  await document.fonts.load(`900 200px ${font}`); await tick(); late = false; dressAll(); resize(); applyLight(1);
  const base = gearFor(v), kits = [{ top: "tee", legs: "shorts", head: "" }, { top: "tee", legs: "shorts", head: "cap", shades: true, day: true }, { top: "tee", legs: "shorts", head: "cap", shell: true, lamp: true, vest: true }, { top: "jacket", legs: "tights", head: "beanie", gloves: true, gaiter: true, lamp: true }, { top: "jacket", legs: "tights", head: "balaclava" }, { top: "long", legs: "half", head: "band" }];
  for (const c of crowd) { for (const k of kits) c.f.wear(outfit(dress({ ...base, lamp: false, ...k }, c.who), c.who)); c.f.wear(outfit(c.gear, c.who)); c.f.root.traverse((o) => { if (o.isMesh) dapple(o.material); }); await tick(); }
  const kinds = new Map(), kind = (o) => o.material.customProgramCacheKey() + o.material.type + (o.material.isShaderMaterial ? o.id : "") + !!o.isSkinnedMesh; scene.traverse((o) => { if (o.isMesh && !kinds.has(kind(o))) kinds.set(kind(o), o); });
  // compile while the pictures download; the graphics driver does this in the background
  const few = [...kinds.values()], plain = new THREE.WebGLRenderTarget(1, 1), jobs = [leaves.prepare(plain)]; R.setRenderTarget(surface); jobs.push(R.compileAsync(bakeScene, bakeCam)); R.setRenderTarget(null);
  for (const o of few) { jobs.push(R.compileAsync(o, cam, scene)); if (o.customDepthMaterial) { const m = o.material; o.material = o.customDepthMaterial; R.setRenderTarget(plain); jobs.push(R.compileAsync(o, cam, scene)); R.setRenderTarget(null); o.material = m; } await tick(); }
  await Promise.all([...jobs, ...loading]); for (const k in G) if (k.startsWith("t") && G[k].value?.image?.src) { R.initTexture(G[k].value); await tick(); }
  // the first draw of each still costs a little: one at a time, out of sight
  for (const o of few) { const shown = []; scene.traverse((x) => { if (x !== scene && !x.isLight) { shown.push([x, x.visible]); x.visible = !x.isMesh || x === o; } }); if (o !== ground) { R.setRenderTarget(mirror); R.render(scene, cam); R.setRenderTarget(null); } R.render(scene, cam); shown.forEach(([x, on]) => { x.visible = on; }); await tick(); }
  live = true; if (late) { applyLight(1); dressAll(); seat(true); repaint(true); }
  leaves.render(true); bake(); frame(performance.now()); await tick(); await tick(); onLive();
  watcher = new ResizeObserver(() => { if (stage.clientWidth === W && stage.clientHeight === H) return; resize(); if (still) requestAnimationFrame(frame); }); watcher.observe(stage);
}
start().catch((e) => { if (e !== GONE) onFail(e); });
return {
  set(next) { v = next; if (!live) { late = true; return; } dressAll(); seat(still); if (still) { repaint(false); requestAnimationFrame(frame); } else stale = true; },
  destroy() { gone = true; looker.disconnect(); watcher?.disconnect(); R.dispose(); },
};
}
