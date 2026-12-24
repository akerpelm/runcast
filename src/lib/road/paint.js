import { clamp, pieces } from "./util.js";
/** Paints the hour, the kit and the crossing onto a canvas. get() returns { v, small, W, H, dpr, snow }; parts are the page elements it lines up with. */
export function painter(parts, font, get) {
const { stage, bar, kit, clock } = parts; let at, v, small, W, H, dpr;
/* ---- paint: drawn in page pixels, so it lines up with the controls laid over it ---- */
const INK = { white: "#f4f2ea", yellow: "#ffc417" };
const ICON = { // 100 x 100 stencils with the bridges a real stencil needs
  tee: "M30 14 6 30 16 50 27 44V88H48V20C42 20 36 18 30 14ZM70 14 94 30 84 50 73 44V88H52V20C58 20 64 18 70 14Z", long: "M32 12 18 20 6 78 18 82 29 44V88H48V18C42 18 37 16 32 12ZM68 12 82 20 94 78 82 82 71 44V88H52V18C58 18 63 16 68 12Z", singlet: "M32 10H40C40 22 43 30 48 32V90H26V46C32 42 34 32 32 10ZM68 10H60C60 22 57 30 52 32V90H74V46C68 42 66 32 68 10Z",
  jacket: "M34 8 18 18 5 76 17 81 28 46V90H47V22L34 16ZM66 8 82 18 95 76 83 81 72 46V90H53V22L66 16ZM38 6H62V13L50 19 38 13Z", zip: "M34 10 18 19 6 77 18 81 29 45V88H71V45L82 81 94 77 82 19 66 10V20L53 24V50H47V24L34 20Z", shorts: "M18 20H82V29H18ZM17 33H47V46L42 82H8ZM53 33H83L92 82H58L53 46Z", tights: "M28 6H72V14H28ZM27 18H47V40L43 94H31ZM53 18H73L69 94H57L53 40Z",
  beanie: "M18 60C18 30 32 18 47 17V60ZM53 17C68 18 82 30 82 60H53ZM12 65H88V84H12ZM44 4H56V13H44Z", cap: "M14 58C14 34 30 24 44 23V58ZM49 23C66 24 76 38 77 58H49ZM14 63H77L98 70V76L62 73H14Z", band: "M8 40C30 30 70 30 92 40V62C70 52 30 52 8 62Z", balaclava: "M22 46C22 20 36 10 50 10S78 20 78 46V50H22ZM22 66H78V92H22ZM16 50H22V66H16ZM78 50H84V66H78Z", gaiter: "M22 24C40 32 60 32 78 24V46C60 54 40 54 22 46ZM20 52C40 60 60 60 80 52L84 80C60 90 40 90 16 80Z",
  gloves: "M10 44 22 40V12H29V38H32V8H39V38H42V12H48V62H22ZM22 67H48V88H22ZM90 44 78 40V12H71V38H68V8H61V38H58V12H52V62H78ZM52 67H78V88H52Z", shades: "M4 36H46V46C46 62 12 64 8 48ZM54 36H96L92 48C88 64 54 62 54 46ZM47 38H53V43H47Z", vest: "M30 8H40L47 30V44H26V34C31 28 32 18 30 8ZM70 8H60L53 30V44H74V34C69 28 68 18 70 8ZM26 49H74V60H26ZM26 65H47V92H26ZM53 65H74V92H53Z", lamp: "M6 44C16 28 30 24 36 24V34C28 36 20 42 14 52ZM94 44C84 28 70 24 64 24V34C72 36 80 42 86 52ZM39 18H61V42H39ZM47 48H53V66H47ZM28 50 34 47 40 62 34 65ZM72 50 66 47 60 62 66 65Z" };
const line = (c, x, y, w, h) => c.fillRect(x, y, w, h);
function layout() {
  const b = (e) => { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  return { bar: b(bar), kit: b(kit), clock: b(clock) };
}
/** Real edges of a word at 200px, read from its pixels: Safari's measureText includes the blank space either side. */
const inks = new Map();
function ink(text) {
  if (inks.has(text)) return inks.get(text);
  const e = document.createElement("canvas"), w = e.width = 700, h = e.height = 260, x0 = 60, c = e.getContext("2d", { willReadFrequently: true }); c.font = `900 200px ${font}`; c.fillText(text, x0, 210); const a = c.measureText(text).actualBoundingBoxAscent, d = c.getImageData(0, 0, w, h).data;
  let from = w, to = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { from = Math.min(from, x); to = Math.max(to, x + 1); }
  const r = { a, l: x0 - from, tw: to - from }; inks.set(text, r); return r;
}
function stretch(c, text, x, y, w, h, align = "left", max = 9) { c.save(); c.font = `900 200px ${font}`; const { a, l, tw } = ink(text), sy = h / a, sx = Math.min(w / tw, sy * max), dx = align === "right" ? w - tw * sx : align === "center" ? (w - tw * sx) / 2 : 0; c.translate(x + dx + l * sx, y + h); c.scale(sx, sy); c.fillText(text, 0, 0); c.restore(); return tw * sx; }
const LABEL = () => small ? 15 : 24;
/** Where each stencil goes, and how far down the last label reaches, so the cleared patch always covers all of them. */
function kitGrid(L) { const n = pieces(v.kit).length, cols = small ? Math.max(4, Math.ceil(n / (n > 5 ? 2 : 1))) : Math.min(4, Math.max(3, Math.ceil(n / 2))), rows = Math.ceil(n / cols), cw = L.kit.w / cols, rh = Math.min(L.kit.h / Math.max(rows, small ? 1 : 1.6), cw * 1.32), s = Math.min(cw * .72, rh * .72, rh - LABEL() - 10); return { cols, cw, rh, s, bottom: (rows - 1) * rh + s + LABEL() }; }
/**
 * photos: the same road photographed { paint, tar } under this hour's light. The simple version passes them, so its
 * lettering takes the shadows and lamplight; the 3D road lights the paint itself.
 */
function drawPaint(cv, photos) {
  ({ v, small, W, H, dpr } = at = get()); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, W, H); const L = layout(), [n, ap] = v.time.split(/\s/);
  const letters = []; const plow = at.snow; if (plow) { c.fillStyle = c.strokeStyle = "#33353c"; c.lineJoin = "round"; if (photos) { c.shadowColor = "#33353c"; c.shadowBlur = 12 * dpr; } for (const [x, y, w, h] of [[L.clock.x - 16, L.clock.y - 14, L.clock.w * .9, L.clock.h + 30], [L.kit.x - 14, L.kit.y - 12, L.kit.w, kitGrid(L).bottom + 24], [L.bar.x - 8, L.bar.y - (small ? 74 : 56), L.bar.w + 16, L.bar.h + (small ? 90 : 76)]]) { c.beginPath(); const N = 40; for (let i = 0; i <= N; i++) c.lineTo(x + w * i / N, y + Math.sin(i * 1.7) * 4 + Math.sin(i * .6) * 6); for (let i = 1; i < 12; i++) c.lineTo(x + w + Math.sin(i * 1.9) * 6 + Math.sin(i * .8) * 5, y + h * i / 12); for (let i = N; i >= 0; i--) c.lineTo(x + w * i / N, y + h + Math.sin(i * 1.3 + 2) * 4 + Math.sin(i * .5) * 5); for (let i = 11; i > 0; i--) c.lineTo(x + Math.sin(i * 1.6) * 6 + Math.sin(i * .7) * 5, y + h * i / 12); c.fill(); }
    c.shadowColor = "transparent"; c.shadowBlur = 0; if (photos?.tar) keepTo(c, photos.tar); }
  const B = L.bar, cell = B.w / 24, top = B.y + 26, full = B.h - 60;
  c.fillStyle = "rgba(23,24,27,.62)"; line(c, B.x - 4, top + full + 5, B.w + 8, 27); // fresh tar under the hours, so they read in any light
  const under = photos && copyOf(cv); if (photos) c.clearRect(0, 0, W, H);
  c.fillStyle = INK.white; const k = L.clock, nw = stretch(c, n, k.x, k.y, k.w * (n.length > 1 ? .70 : .56), k.h, "left", 1.15); clock.dataset.shape = nw / k.h; stretch(c, ap, k.x + nw + k.w * .035, k.y + k.h * .5, k.w * .27, k.h * .5, "left", 1);
  // kit stencils
  const ps = pieces(v.kit), { cols, cw, rh, s, bottom } = kitGrid(L); kit.dataset.bottom = L.kit.y + bottom + 6;
  ps.forEach(([id, name], i) => { const x = L.kit.x + (i % cols) * cw, y = L.kit.y + Math.floor(i / cols) * rh; c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fill(new Path2D(ICON[id])); c.restore(); letters.push(() => { c.fillStyle = "#fff"; c.font = `800 ${small ? 12 : Math.min(19, cw * .135)}px ${font}`; c.shadowColor = "rgba(20,21,24,.85)"; c.shadowBlur = 7 * dpr; c.fillText(name, x, y + s + LABEL()); c.fillText(name, x, y + s + LABEL()); c.shadowBlur = 0; c.shadowColor = "transparent"; c.fillStyle = INK.white; }); });
  // the crossing: 24 stripes, longer is better
   v.hours.forEach((h, i) => { const q = h.passed ? .06 : [1, .74, .5, .26, .1][h.band], hh = full * q, x = B.x + i * cell + cell * .16, w = cell * .68; c.globalAlpha = h.passed ? .45 : 1; c.fillStyle = h.best ? INK.yellow : INK.white; line(c, x, top + full - hh, w, hh);
    const gap = Math.abs(i - v.hourIndex), lab = small ? i % 4 === 0 && gap > 3 : gap > (cell < 50 ? 1 : 0) + (cell < 90 ? 1 : 0) - (cell >= 50 && cell < 90 ? 0 : 0); if (lab) letters.push(() => { c.globalAlpha = h.passed ? .45 : 1; c.fillStyle = "#fff"; c.font = `700 ${small ? 12 : 15}px ${font}`; c.textAlign = "center"; c.fillText(h.short, B.x + (i + .5) * cell, top + full + 23.5); c.textAlign = "left"; c.globalAlpha = 1; });
    if (h.best) { const bw = small ? 38 : 46, bh = small ? 19 : 22, bx = clamp(B.x + (i + .5) * cell - bw / 2, B.x, B.x + B.w - bw), by = top + full - hh - bh; c.globalAlpha = 1; c.fillStyle = INK.yellow; line(c, bx, by, bw, bh + 1); c.fillStyle = "#17181b"; c.font = `900 ${small ? 13 : 16}px ${font}`; c.textAlign = "center"; c.fillText("Best", bx + bw / 2, by + bh - 5); c.textAlign = "left"; } c.globalAlpha = 1; });
  if (photos) { shadeBy(cv, c, photos.paint); beneath(c, under); if (photos.dim) dimUnder(c, lettered()); }
  letters.forEach((letter) => letter());
}
/* ---- the simple version: photographs in place of light ---- */
const copyOf = (cv) => { const e = document.createElement("canvas"); e.width = cv.width; e.height = cv.height; e.getContext("2d").drawImage(cv, 0, 0); return e; };
/** Fills the canvas with a photo the way CSS "cover" does, so it lines up with the ground behind. */
const cover = (c, photo) => { const s = Math.max(W / photo.width, H / photo.height), w = photo.width * s, h = photo.height * s; c.drawImage(photo, (W - w) / 2, (H - h) / 2, w, h); };
const mode = (c, how, draw) => { c.save(); c.globalCompositeOperation = how; draw(); c.restore(); };
/** Shows the photo only where something is already painted. */
const keepTo = (c, photo) => mode(c, "source-in", () => cover(c, photo));
/** Multiplies the paint by its photo, then trims back to the paint's own shape. */
const shadeBy = (cv, c, photo) => { const shape = copyOf(cv); mode(c, "multiply", () => cover(c, photo)); mode(c, "destination-in", () => c.drawImage(shape, 0, 0, W, H)); };
const beneath = (c, layer) => mode(c, "destination-over", () => c.drawImage(layer, 0, 0, W, H));
/** Soft dark tar behind small lettering where the road is bright or busy: only the shadows of boxes drawn far off the canvas. */
const dimUnder = (c, boxes) => mode(c, "destination-over", () => { c.shadowColor = "rgba(14,13,14,.6)"; c.shadowBlur = (small ? 44 : 110) * dpr; c.shadowOffsetX = 9999 * dpr; for (const b of boxes) c.fillRect(b.x - 9999, b.y, b.w, b.h); });
/** The boxes holding small lettering, in page pixels: the kit, and the row of hours. Right after drawPaint, which sets the sizes. */
function lettered() { const L = layout(), g = kitGrid(L); return [{ x: L.kit.x, y: L.kit.y, w: g.cols * g.cw, h: g.bottom + 6 }, { x: L.bar.x, y: L.bar.y + L.bar.h - 32, w: L.bar.w, h: 32 }]; }
return { layout, drawPaint, lettered };
}
