import type { WeekEffort } from "./effort";
import type { Light } from "./light";
import { createLoop, createProgram, fitCanvas, uniforms, type Frame, type SceneRenderer } from "./gl";

/**
 * The week as terrain. x is the hour, height is how good the hour is, and each
 * later day is a ridge further back. Hours past midnight run into the
 * neighbouring day's real forecast, so the edges are data too.
 */
export type TerrainTarget = {
  week: WeekEffort;
  day: number;
  light: Light;
  /** 0..1 snow cover and dryness, from the hour's temperature. */
  snow: number;
  dry: number;
  frame: Frame;
};

const HOUR_MIN = -36;
const HOUR_SPAN = 96;
const PER_HOUR = 10;
const PER_DAY = 40;
const TEX_W = HOUR_SPAN * PER_HOUR + 1;
const DAY_SPAN = 8;
const TEX_H = DAY_SPAN * PER_DAY + 1;
const DAY_MIN = -1;
/** Height of the hardest hour, in units of the camera's own height scale. */
export const RIDGE = 1.12;
/** Scene height divided by this is one unit; the pin uses it to stand on the ground. */
export const VIEW_UNITS = 1.75;
const MAX_DAYS_PER_SECOND = 4;
const GRID_X = 480;
/** One mesh row per texture row, so crests land on vertices and stay sharp. */
const GRID_Z = TEX_H;

const smooth = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, seed: number) => {
  const at = (i: number) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  const i = Math.floor(x);
  const t = smooth(x - i);
  return at(i) * (1 - t) + at(i + 1) * t;
};

/** Monotone cubic through the hourly values: exact at every hour, no overshoot, so the best hour is truly the highest point. */
function crest(values: number[], at: number): number {
  const v = (i: number) => values[Math.min(values.length - 1, Math.max(0, i))] ?? 0;
  const i = Math.floor(at);
  const t = at - i;
  const slope = (k: number) => {
    const before = v(k) - v(k - 1);
    const after = v(k + 1) - v(k);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v(i) + (t3 - 2 * t2 + t) * slope(i) + (3 * t2 - 2 * t3) * v(i + 1) + (t3 - t2) * slope(i + 1);
}

/**
 * Each day's crest is that day's hours and nothing else. The gullies are cut only
 * into the slopes between days, where there is no hour to misread.
 */
export function buildHeights(week: WeekEffort): Float32Array {
  const { values, dayStart } = week;
  const last = values.length - 1;
  const crestAt = (day: number, hour: number) => {
    const start = dayStart[Math.min(dayStart.length - 1, Math.max(0, day))] ?? 0;
    return crest(values, Math.min(last, Math.max(0, start + hour)));
  };
  const out = new Float32Array(TEX_W * TEX_H);
  for (let i = 0; i < TEX_W; i++) {
    const hour = HOUR_MIN + i / PER_HOUR;
    const crests = Array.from({ length: DAY_SPAN + 1 }, (_, d) => crestAt(DAY_MIN + d, hour));
    for (let j = 0; j < TEX_H; j++) {
      const d = Math.min(DAY_SPAN - 1, Math.floor(j / PER_DAY));
      const f = j / PER_DAY - d;
      const down = 2 * Math.min(f, 1 - f);
      const base = (crests[d] ?? 0) * (1 - smooth(f)) + (crests[d + 1] ?? 0) * smooth(f);
      const side = d * 2 + (f > 0.5 ? 1 : 0);
      const spur = Math.abs(noise(hour * 0.85 + down * 0.5, side) * 2 - 1) * 0.65 + Math.abs(noise(hour * 2.1 - down * 0.7, side + 40) * 2 - 1) * 0.35;
      const cut = (1 - spur) * smooth(Math.min(1, down / 0.55)) * (1 - down) * 0.62;
      out[j * TEX_W + i] = base * (0.16 + 0.84 * (1 - down) ** 1.2) * (1 - cut) * RIDGE;
    }
  }
  return out;
}

const COMMON = `
uniform sampler2D uHeight; uniform float uDay, uUnit;
const float DEPTH = .92;
float ground(float hour, float z){
  float e = texture(uHeight, vec2(((hour - (${HOUR_MIN}.0)) * ${PER_HOUR}.0 + .5) / ${TEX_W}.0, ((z - (${DAY_MIN}.0)) * ${PER_DAY}.0 + .5) / ${TEX_H}.0)).r;
  // The chosen day stands at full height. Later days, and the hours either side of midnight, are scenery, so they sit low.
  float backdrop = mix(1., .42, smoothstep(.12, .8, z - uDay));
  float today = smoothstep(-3., -.2, hour) * (1. - smoothstep(23.2, 26., hour));
  return e * smoothstep(uDay - .62, uDay - .1, z) * backdrop * mix(.3, 1., today);
}`;

const VERT = `${COMMON}
in vec2 aGrid; uniform vec2 uSize; uniform float uCx, uPph, uV, uHorizon, uCam;
out float vHour, vZ, vDist;
void main(){
  // Rows stay pinned to the ground while the camera moves; rows that slide across a sharp crest make it blink.
  float z = min(floor(uDay * ${PER_DAY}.0) / ${PER_DAY}.0 - 1. + aGrid.y * ${DAY_SPAN}.0, 7.);
  float s = 3.1 / (3.1 + (z - uDay) * DEPTH);
  float left = -(uCx + 30.) / (uPph * s), right = (uSize.x - uCx + 30.) / (uPph * s);
  float hour = 11.5 + mix(left, right, aGrid.x);
  float h = ground(hour, z);
  vec2 px = vec2(uCx + (hour - 11.5) * uPph * s, uHorizon + (uCam - h) * uV * s);
  vec2 ndc = vec2(px.x / uSize.x * 2. - 1., 1. - px.y / uSize.y * 2.);
  gl_Position = vec4(ndc / s, (((z - uDay) + 1.1) / 9. * 2. - 1.) / s, 1. / s);
  vHour = hour; vZ = z; vDist = (z - uDay) * DEPTH;
}`;

const FRAG = `${COMMON}
in float vHour, vZ, vDist; out vec4 outColor;
uniform vec3 uSun, uDirect, uAmbient, uHaze; uniform float uSnow, uDry, uPassed, uStill; uniform sampler2D uShade;
void main(){
  float e = ground(vHour, vZ);
  // Far ridges shrink below a pixel; sampling wider there averages them instead of sparkling.
  vec2 eps = max(vec2(.1, .026), fwidth(vec2(vHour, vZ)) * vec2(.75, 1.));
  float dx = (ground(vHour + eps.x, vZ) - ground(vHour - eps.x, vZ)) / (2. * eps.x * uUnit);
  float dz = (ground(vHour, vZ + eps.y) - ground(vHour, vZ - eps.y)) / (2. * eps.y * DEPTH);
  vec3 n = normalize(vec3(-dx * .8, 1., -dz * .8));
  float diffuse = max(0., dot(n, uSun));
  vec2 at = vec2(((vHour - (${HOUR_MIN}.0)) * ${PER_HOUR}.0 + .5) / ${TEX_W}.0, ((vZ - (${DAY_MIN}.0)) * ${PER_DAY}.0 + .5) / ${TEX_H}.0);
  vec2 px = 1.2 / vec2(${TEX_W}.0, ${TEX_H}.0);
  float shade = (texture(uShade, at).r * 2. + texture(uShade, at + px).r + texture(uShade, at - px).r + texture(uShade, at + vec2(px.x, -px.y)).r + texture(uShade, at + vec2(-px.x, px.y)).r) / 6.;
  // Hours that are over lie under fog and out of the shade of the hills ahead.
  float gone = (1. - smoothstep(uPassed - 1.3, uPassed - .3, vHour)) * (1. - smoothstep(.35, .6, vZ)) * step(.5, uPassed);
  shade = mix(shade, 1., gone);
  // Contour lines every tenth of the climb, so height can be read, not guessed.
  float level = e / .112, edge = fwidth(level);
  float contour = (1. - smoothstep(edge * .5, edge * 1.6, abs(fract(level - .5) - .5))) * (1. - smoothstep(.25, .6, edge)) * step(.4, level);
  // Hypsometric tints: teal valley, meadow, ochre slope, pale summit.
  vec3 c = mix(vec3(.13,.40,.37), vec3(.46,.58,.33), smoothstep(.02,.44,e));
  c = mix(c, vec3(.83,.68,.45), smoothstep(.28,.86,e));
  c = mix(c, vec3(.96,.90,.87), smoothstep(.62,1.16,e));
  c = mix(c, c * vec3(1.18,.95,.62) + vec3(.06,.02,0.), uDry * (1. - smoothstep(.7,1.,e)));
  float cover = smoothstep(1.05 - uSnow * 1.1, 1.3 - uSnow * 1.1, e + n.y * .28);
  c = mix(c, vec3(.94,.96,1.), cover * step(.01, uSnow));
  vec3 lit = c * (uAmbient * (.62 + .38 * n.y) + uDirect * diffuse * shade * 1.12);
  float hollow = clamp((ground(vHour - .9, vZ) + ground(vHour + .9, vZ)) * .5 - e, 0., .3);
  lit *= (1. - hollow * .9) * (1. - contour * .15 * uStill);
  // Later days step back at once, so the chosen day is the only skyline that competes for the eye.
  float haze = max((1. - exp(-max(0., vDist - .2) * 1.3)) * .86, smoothstep(4.4, 6.2, vDist + uDay * DEPTH));
  vec3 col = mix(lit, uHaze, haze);
  col = mix(col, mix(vec3(dot(col, vec3(.3, .6, .1))), uHaze, .62), gone * .55);
  outColor = vec4(col, 1.);
}`;

/** Shadows are worked out per point of ground, not per screen pixel, so they stay put while the camera moves. */
const SHADE_VERT = `void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
const SHADE_FRAG = `${COMMON}
uniform vec3 uSun; out vec4 outColor;
void main(){
  vec2 p = vec2((gl_FragCoord.x - .5) / ${PER_HOUR}.0 + (${HOUR_MIN}.0), (gl_FragCoord.y - .5) / ${PER_DAY}.0 + (${DAY_MIN}.0));
  float e = ground(p.x, p.y), shade = 1.;
  for (int i = 1; i <= 110; i++) {
    float t = float(i) * .017;
    float over = ground(p.x + uSun.x * t / uUnit, p.y + uSun.z * t / DEPTH) - (e + uSun.y * t);
    shade = min(shade, 1. - smoothstep(.006, .05 + t * .12, over));
  }
  outColor = vec4(shade, 0., 0., 1.);
}`;

export function createTerrain(canvas: HTMLCanvasElement): SceneRenderer<TerrainTarget> {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) throw new Error("WebGL2 unavailable");
  const program = createProgram(gl, VERT, FRAG);
  const u = uniforms(gl, program);
  const shadeProgram = createProgram(gl, SHADE_VERT, SHADE_FRAG);
  const su = uniforms(gl, shadeProgram);
  gl.useProgram(program);

  const grid = new Float32Array(GRID_X * GRID_Z * 2);
  for (let j = 0; j < GRID_Z; j++) for (let i = 0; i < GRID_X; i++) grid.set([i / (GRID_X - 1), j / (GRID_Z - 1)], (j * GRID_X + i) * 2);
  const index = new Uint32Array((GRID_X - 1) * (GRID_Z - 1) * 6);
  let k = 0;
  for (let j = 0; j < GRID_Z - 1; j++) {
    for (let i = 0; i < GRID_X - 1; i++) {
      const a = j * GRID_X + i;
      index.set([a, a + 1, a + GRID_X, a + 1, a + GRID_X + 1, a + GRID_X], k);
      k += 6;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "aGrid");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  const texture = (unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, p, v);
  };
  texture(0);
  texture(1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TEX_W, TEX_H, 0, gl.RED, gl.UNSIGNED_BYTE, null);
  const shadeTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.uniform1i(u("uHeight"), 0);
  gl.uniform1i(u("uShade"), 1);

  let target: TerrainTarget | null = null;
  let heightKey = "";
  let live: number[] = [];

  const vectorOf = (t: TerrainTarget) => [t.day, ...t.light.direction, ...t.light.direct, ...t.light.ambient, ...t.light.skyHorizon.map((v) => v / 255), t.snow, t.dry];

  function draw(): void {
    if (!target || !gl) return;
    const { w, h } = fitCanvas(canvas, 2_600_000);
    const { frame } = target;
    const pph = (frame.x1 - frame.x0) / 23;
    const v = frame.height / VIEW_UNITS;
    const hourUnit = pph / v;
    const key = `${target.week.values.length}:${target.week.values.slice(0, 200).map((x) => x.toFixed(3)).join()}`;
    if (key !== heightKey) {
      heightKey = key;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, TEX_W, TEX_H, 0, gl.RED, gl.FLOAT, buildHeights(target.week));
    }
    const at = (i: number) => live[i] ?? 0;
    const sun = [at(1), at(2), at(3)];
    const len = Math.hypot(...sun) || 1;

    gl.useProgram(shadeProgram);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTarget);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, TEX_W, TEX_H);
    gl.uniform1f(su("uDay"), at(0));
    gl.uniform1f(su("uUnit"), hourUnit);
    gl.uniform3f(su("uSun"), at(1) / len, at(2) / len, at(3) / len);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u("uSize"), w, h);
    gl.uniform1f(u("uDay"), at(0));
    gl.uniform1f(u("uUnit"), hourUnit);
    gl.uniform1f(u("uCx"), (frame.x0 + frame.x1) / 2);
    gl.uniform1f(u("uPph"), pph);
    gl.uniform1f(u("uV"), v);
    gl.uniform1f(u("uHorizon"), frame.ground - frame.height);
    gl.uniform1f(u("uCam"), frame.height / v);
    gl.uniform3f(u("uSun"), at(1) / len, at(2) / len, at(3) / len);
    gl.uniform3f(u("uDirect"), at(4), at(5), at(6));
    gl.uniform3f(u("uAmbient"), at(7), at(8), at(9));
    gl.uniform3f(u("uHaze"), at(10), at(11), at(12));
    gl.uniform1f(u("uPassed"), target.week.passed);
    // Contour lines fade while the camera travels; thin lines sweeping past read as flicker.
    gl.uniform1f(u("uStill"), 1 - Math.min(1, Math.abs(target.day - at(0)) * 12));
    gl.uniform1f(u("uSnow"), at(13));
    gl.uniform1f(u("uDry"), at(14));
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
  }

  const loop = createLoop((dt) => {
    if (!target) return true;
    const goal = vectorOf(target);
    const pull = 1 - Math.exp(-dt * 7);
    let settled = true;
    live = goal.map((g, i) => {
      const from = live[i] ?? g;
      const step = (g - from) * pull;
      // Index 0 is the camera's day. Capped so a jump of several days glides past each ridge instead of strobing.
      const next = from + (i === 0 ? Math.min(MAX_DAYS_PER_SECOND * dt, Math.max(-MAX_DAYS_PER_SECOND * dt, step)) : step);
      if (Math.abs(g - next) < 0.002) return g;
      settled = false;
      return next;
    });
    draw();
    return settled;
  });

  const observer = new ResizeObserver(() => loop.wake());
  observer.observe(canvas);

  return {
    set: (next, animate) => {
      target = next;
      if (!animate || !live.length) live = vectorOf(next);
      loop.wake();
    },
    destroy: () => {
      observer.disconnect();
      loop.stop();
    },
  };
}
