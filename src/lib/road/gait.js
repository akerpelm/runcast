// Stride maths from the Runner prototype's athlete.js, unchanged. Angles in radians, lengths in centimetres.
const TAU = Math.PI * 2, R = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const pol = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
const THIGH_L = 46, SHANK_L = 45, ANKLE_H = 11.5, BALL = 12.5;

/* Stride by speed. m/s, steps per second, contact seconds, peak knee bend in swing, thigh lift, arm swing, elbow bend, heel rise at toe-off, trunk lean.
   Faster rows follow Hanley et al. 2020 (2017 World Championship marathon: 4.79 m/s at 3.07 Hz, 4.06 m/s at 3.17 Hz, knee closing to 50-65 degrees). Slower rows are estimates. */
const GAIT = [[2.1, 2.58, .315, 78, 27, 25, 94, 44, 5], [2.6, 2.70, .285, 88, 31, 28, 97, 48, 5.5], [3.15, 2.80, .252, 99, 36, 31, 101, 52, 6], [4.06, 3.03, .208, 115, 44, 37, 108, 57, 7], [4.79, 3.07, .186, 127, 51, 41, 113, 60, 7.5], [5.7, 3.2, .165, 132, 57, 45, 114, 62, 8]];
const gaitAt = (v) => { let i = 0; while (i < GAIT.length - 2 && GAIT[i + 1][0] < v) i++; const a = GAIT[i], b = GAIT[i + 1], t = clamp((v - a[0]) / (b[0] - a[0])); return a.map((x, k) => lerp(x, b[k], t)); };
function spline(keys, t) {
  const n = keys.length, at = (i) => { const k = keys[((i % n) + n) % n]; return [k[0] + Math.floor(i / n), k[1]]; };
  let i = -1; while (i < n - 1 && keys[i + 1][0] <= t) i++;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], u = (t - b[0]) / h;
  const sl = (p, q, r) => { const l = (q[1] - p[1]) / (q[0] - p[0]), m = (r[1] - q[1]) / (r[0] - q[0]), w = (q[0] - p[0]) / (r[0] - p[0]); return l * (1 - w) + m * w; };
  const m1 = sl(a, b, c) * h, m2 = sl(b, c, d) * h;
  return (2*u**3 - 3*u**2 + 1) * b[1] + (u**3 - 2*u**2 + u) * m1 + (-2*u**3 + 3*u**2) * c[1] + (u**3 - u**2) * m2;
}
const N = 120, cache = new Map();
/** One full stride at a speed. The planted foot is locked to the road and the knee is solved from it, so feet never skate. */
export const gait = (speed) => {
  const v = Math.round(clamp(speed, 2.1, 5.7) * 20) / 20; if (cache.has(v)) return cache.get(v);
  const [, cad, tc, kneeMax, lift, arm, elbow, riseMax, lean] = gaitAt(v), step = 1 / cad, tf = step - tc, s = tc / (2 * step);
  const up = 9.81 * tf / 2 * 100, drop = up * tc / Math.PI, low = lerp(94.2, 92.4, clamp((v - 2.1) / 2.7)), yc = low + drop, cm = v * 100;
  // Hip height: a sprung dip while a foot is down, then a true ballistic arc between steps.
  const hipY = (ph) => { const t = (((ph * 2) % 1 + 1) % 1) * step; return t < tc ? yc - drop * Math.sin(Math.PI * t / tc) : yc + up * (t - tc) - 981 * (t - tc) ** 2 / 2; };
  const pelvis = (ph) => 4.2 * Math.cos((ph - .02) * TAU);
  const fit = [.82, .42], rise = riseMax * fit[0], travel = cm * tc, x0 = travel * fit[1], strike = lerp(9, 2, clamp((v - 2.4) / 2));
  const T = [], K = [], A = [];
  const SOLE = [[-9.4, 10.6], [-5, 11.5], [10.5, 11.5], [15.4, 11.1], [19.6, 9.6], [22.4, 7]];
  const high = (a) => Math.max(...SOLE.map(([x, y]) => -x * Math.sin(a) + y * Math.cos(a)));
  const heel = (q) => q > .5 ? -rise * ((q - .5) / .5) ** 1.7 : 0;
  // As the heel lifts, the ankle rolls forward over the sole, so sum that travel in small steps.
  const roll = (q) => { let d = 0; for (let j = 0; j < 40; j++) { const a = lerp(.5, q, j / 40), b = lerp(.5, q, (j + 1) / 40); d += high(heel((a + b) / 2) * R) * (heel(a) - heel(b)) * R; } return d; };
  for (let i = 0; i <= 14; i++) {
    const q = i / 14, ph = q * s, bx = x0 - cm * q * tc, th = q < .16 ? strike * (1 - q / .16) : heel(q), a = th * R;
    // toe up: roll about the heel. heel up: roll about the ball.
    const px = th > 0 ? -BALL - 5 : 0, rx = -BALL - px, ry = -ANKLE_H;
    const ax = th < 0 ? bx - BALL + roll(q) : bx + px + rx * Math.cos(a) + ry * Math.sin(a), ay = -high(a);
    const dx = ax - pelvis(ph), dy = hipY(ph) + ay, d = Math.min(Math.hypot(dx, dy), THIGH_L + SHANK_L - .35);
    const base = Math.atan2(dx, dy), h = Math.acos(clamp((THIGH_L ** 2 + d * d - SHANK_L ** 2) / (2 * THIGH_L * d), -1, 1)), k = Math.PI - Math.acos(clamp((THIGH_L ** 2 + SHANK_L ** 2 - d * d) / (2 * THIGH_L * SHANK_L), -1, 1));
    T.push([ph, (base + h) / R]); K.push([ph, k / R]); A.push([ph, th - (base + h - k) / R]);
  }
  const w = (u) => s + (1 - s) * u, k1 = K[14][1];
  T.push([w(.2), lerp(T[14][1], lift, .24)], [w(.45), lift * .62], [w(.7), lift], [w(.87), lift * .86]);
  K.push([w(.2), lerp(k1, kneeMax, .56)], [w(.43), kneeMax], [w(.68), kneeMax * .72], [w(.87), Math.max(18, kneeMax * .24)]);
  A.push([w(.2), -14], [w(.45), -3], [w(.72), 3], [w(.9), 4]);
  const F = Array.from({ length: N }, (_, i) => { const p = i / N; return { t: spline(T, p) * R, k: Math.max(3, spline(K, p)) * R, a: spline(A, p) * R, y: hipY(p), x: pelvis(p) }; });
  const g = { v, cm, rate: cad / 2, spm: Math.round(cad * 60), F, arm, elbow, lean: lean * R, s, low };
  cache.set(v, g); return g;
};
const pick = (g, p) => { p = ((p % 1) + 1) % 1 * N; const i = Math.floor(p), a = g.F[i], b = g.F[(i + 1) % N], u = p - i; return { t: lerp(a.t, b.t, u), k: lerp(a.k, b.k, u), a: lerp(a.a, b.a, u), y: lerp(a.y, b.y, u), x: lerp(a.x, b.x, u) }; };
export const strideAt = (phase, g) => {
  const n = pick(g, phase), f = pick(g, phase + .5), hip = [0, -n.y], lean = g.lean + Math.sin((phase * 2 + .1) * TAU) * .012;
  const leg = (q) => { const h = [q.x, -n.y], knee = pol(h, q.t, THIGH_L), sh = q.t - q.k; return { hip: h, knee, ankle: pol(knee, sh, SHANK_L), foot: sh + q.a, bend: q.k }; };
  const tor = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const arm = (p, z, far) => { const s = Math.cos((p + .07) * TAU), rot = -3.2 * Math.cos((p - .02) * TAU), sh = tor(rot - 1, -51 + z), a = (-11 - s * g.arm) * R - lean, e = (g.elbow + 4 - 10 * Math.cos((p + .15) * TAU)) * R, up = far && a < -.1 ? -.1 + (a + .1) * .25 : a, el = pol(sh, up, 31), d = a + e - (far ? clamp((-a - .05) * 2, 0, .72) : 0); return { sh, el, dir: d, wr: pol(el, d, 25.5 - 1.5 * clamp(-s)) }; };
  return { hip, lean, tor, near: leg(n), far: leg(f), armN: arm(phase, 0), armF: arm(phase + .5, -.6, true), head: tor(9, -69.6) };
};

