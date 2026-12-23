// The runners, their clothes and the rules for who wears what.
const INK = "#17181c";
/** Read the app's own kit words into things that can be drawn. */
/** The hour's advice as gear, plus whether the sun is out: that is when the glasses come on. */
export const gearFor = (v) => ({ ...gearOf(v.kit), day: v.sun.alt > .08 && v.raw.cloudCover < 75 && !v.raw.precipitation });
const gearOf = (kit) => {
  const has = (re) => kit.accessories.some((a) => re.test(a)), top = kit.top, bot = kit.bottom;
  return {
    legs: /tights/i.test(bot) && !/shorts/i.test(bot) ? "tights" : /split/i.test(bot) ? "split" : /half tights/i.test(bot) ? "half" : "shorts",
    top: /jacket|shell|insulated/i.test(top) ? "jacket" : /half-zip/i.test(top) ? "zip" : /base layer|long-sleeve/i.test(top) ? "long" : /^singlet/i.test(top) ? "singlet" : "tee",
    shell: has(/shell|water-resistant|wind-resistant/i), gloves: has(/glove/i), sleeves: has(/arm sleeves/i),
    head: has(/balaclava/i) ? "balaclava" : has(/beanie/i) ? "beanie" : has(/headband|ear/i) ? "band" : has(/cap/i) ? "cap" : "",
    gaiter: has(/gaiter|balaclava/i), shades: has(/sunglasses/i), lamp: has(/headlamp/i), vest: has(/vest/i),
  };
};
const shoe = (model, upper, foam, pop, ink, lace) => ({ model, upper, foam, pop, ink, lace });
// tall: height scale. bmi: picks real body measurements. pace: easy seconds per mile. top/low: taste when it is mild. hat, cold: usual headwear. shield: wears glasses by day.
const BONE = "#ece4d2";
/** Prints a top can have. Each runner has their own, so no two shirts on the road match. */
const PRINT = { breton: 1, block: 2, sash: 3, dye: 4, raglan: 5, fade: 6, side: 7, check: 8 };
const shade = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, "0")).join("");
export const CAST = [
  { id: "Maya", fem: 1, tall: .97, bmi: 22, pace: 440, skin: "#a8673f", hair: "#1d1216", head: "pony", mild: "tee", shield: 1, hatStyle: "visor", cold: "beanie", up: 1, wear: { print: "raglan", second: "#c8452b", ring: 1, cap: "#f4d9c4", capTrim: "#c8452b", shellPrint: "raglan", shell2: "#f0c9e8", pom: 1, style: "sun", boxy: 1, top: BONE, trim: "#c8452b", legs: INK, accent: "#d9603b", shell: "#d79bd0", zip: "#7d3f86", lens: "#ff8a3c", sock: BONE, sockTrim: "#c8452b", shoe: shoe("wedge", "#fbfaf6", "#ffffff", "#ff5a1f", "#2c2350", "#ff4a21") } },
  { id: "Theo", tall: 1.04, bmi: 23.5, pace: 400, skin: "#6b3f2a", hair: "#140d0f", head: "fade", beard: 1, mild: "tee", low: "half", hat: "cap", hatStyle: "five", cold: "beanie", pack: 1, wear: { print: "block", second: "#2f3b35", capTrim: "#1f2a26", badge: "#f4f2ea", shellPrint: "block", shell2: "#e8c65a", style: "plain", top: "#5a5f4a", trim: "#d8d2b8", legs: "#8b9b8c", accent: "#e8c65a", cap: "#e8c65a", cap2: BONE, shell: "#3a3a42", zip: "#e8c65a", pack: INK, packTrim: "#e8c65a", lens: "#7fd0ff", sock: INK, sockTrim: "#5a5f4a", shoe: shoe("pod", "#ffd9cf", "#f5f1ea", "#ff6a13", "#1a1a22", "#1a1a22") } },
  { id: "Jun", tall: .99, bmi: 22, pace: 470, skin: "#e3b58d", hair: "#17131a", head: "full", mild: "tee", low: "shorts", liner: 1, hat: "cap", back: 1, hatStyle: "back", cold: "balaclava", shield: 1, wear: { print: "fade", second: "#f29bb8", capTrim: INK, shellPrint: "", shell2: "", style: "plain", boxy: 1, top: "#3f63c9", trim: "#e2b7c9", legs: "#2a2c34", liner: INK, accent: "#3f63c9", cap: "#e9e4d8", cap2: "#e9e4d8", shell: "#4f7f86", zip: "#f0a92c", lens: "#c08bff", sock: "#ffffff", sockTrim: "#ffffff", shoe: shoe("blade", "#f3ecdc", "#ece4d4", "#ff8a1c", INK) } },
  { id: "Rosa", fem: 1, tall: .95, bmi: 33, pace: 610, skin: "#c98a62", hair: "#3a1f16", head: "bun", mild: "tee", low: "half", hat: "band", hatStyle: "visor", cold: "beanie", shield: 1, wear: { print: "dye", second: "#f0a24a", cap: "#f0a24a", capTrim: "#6c4bb0", shellPrint: "raglan", shell2: "#7a3f6e", pom: 1, style: "moth", boxy: 1, top: "#6c4bb0", trim: "#f0b04a", legs: INK, accent: "#f0714a", shell: "#e98a5b", zip: INK, lens: "#ffcf4a", sock: "#ffffff", sockTrim: "#6c4bb0", shoe: shoe("arch", "#ffffff", "#f6f6f2", "#e8283b", INK, INK) } },
  { id: "Walt", tall: 1, bmi: 25.5, pace: 560, skin: "#e8bd9d", hair: "#c9c6c2", head: "fade", beard: 2, mild: "singlet", low: "split", hardy: 1, hat: "cap", hatStyle: "cap", cold: "beanie", wear: { print: "sash", second: BONE, ring: 1, capTrim: "#b8452f", shellPrint: "block", shell2: "#2d4a3e", stripes: 1, style: "plain", top: "#2d4a3e", trim: BONE, legs: "#b8452f", tights: INK, accent: "#b8452f", cap: "#2d4a3e", cap2: "#b8452f", shell: "#d6c9a8", zip: "#b8452f", lens: "#8fe0c0", sock: BONE, sockTrim: "#2d4a3e", shoe: shoe("wedge", "#dff3f2", "#ffffff", "#27b3a6", "#17356b", "#17356b") } },
  { id: "Amina", fem: 1, tall: .97, bmi: 24, pace: 520, skin: "#8b5638", hair: "#140d0f", head: "hijab", mild: "long", low: "tights", wear: { print: "raglan", second: "#4a4fbf", shellPrint: "raglan", shell2: "#4a4fbf", style: "plain", top: "#6a6fe0", trim: "#c3c6ff", legs: "#17182a", accent: "#5a5fc4", shell: "#7d82ea", zip: "#c3c6ff", lens: "#a9b4ff", sock: "#ffffff", shoe: shoe("arch", "#e9e4ff", "#ffffff", "#7a5cff", "#20224a") } },
  { id: "Dre", tall: 1.03, bmi: 28, pace: 490, skin: "#54301f", hair: "#1b1110", head: "locs", mild: "singlet", low: "shorts", liner: 1, hat: "band", hatStyle: "bucket", cold: "balaclava", shield: 1, wear: { print: "side", second: "#2b2430", arms: "#f4f2ea", cap: "#2b2430", capTrim: "#ef7f68", shellPrint: "side", shell2: "#ef7f68", style: "moth", top: "#ef7f68", trim: "#ef7f68", legs: "#5b5346", baggy: 1, liner: INK, accent: "#ef7f68", shell: "#24262e", zip: "#ef7f68", lens: "#ff5a3c", sock: INK, sockTrim: "#ef7f68", shoe: shoe("pod", "#ffffff", "#fff8ec", "#ffcf3f", "#e8472b") } },
  { id: "Freya", fem: 1, tall: 1.01, bmi: 21, pace: 385, skin: "#efc6a8", hair: "#d9a253", head: "braid", mild: "crop", low: "split", hatStyle: "five", cold: "band", shield: 1, pack: 1, wear: { cap: "#ffffff", capTrim: "#ff5a3c", badge: "#ff5a3c", shellPrint: "", shell2: "", style: "plain", top: INK, trim: "#ff5a3c", legs: INK, accent: "#9fc4d6", shell: "#b7d3df", zip: INK, pack: "#e4e0d6", packTrim: "#ff5a3c", lens: "#4a7dff", sock: "#ffffff", sockTrim: INK, shoe: shoe("pod", "#ffe3ee", "#ffffff", "#ff3f86", "#0f3f3a") } },
  { id: "Sam", tall: .98, bmi: 36, pace: 660, skin: "#d9a37c", hair: "#5a3422", head: "full", beard: 1, mild: "tee", low: "shorts", hat: "cap", hatStyle: "bucket", cold: "beanie", shield: 1, wear: { print: "breton", second: "#27406e", capTrim: "#c9743c", shellPrint: "block", shell2: "#3b4a3a", stripes: 1, style: "chrome", boxy: 1, baggy: 1, top: "#f0e8d8", trim: "#27406e", legs: "#7b7a52", accent: "#ff8a3c", cap: "#d9763a", cap2: "#d9763a", shell: "#c9743c", zip: BONE, lens: "#7fe0ff", sock: "#ffffff", sockTrim: "#7b7a52", shoe: shoe("arch", "#d5ecff", "#ffffff", "#ff6a13", "#14305c") } },
  { id: "Nia", fem: 1, tall: .96, bmi: 29, pace: 505, skin: "#7a4a30", hair: "#1b1110", head: "afro", mild: "crop", low: "half", hatStyle: "visor", cold: "balaclava", shield: 1, wear: { cap: "#f2c84b", capTrim: "#5b3a8c", shellPrint: "sash", shell2: "#e8c23f", style: "plain", top: "#5b3a8c", trim: "#f2c84b", legs: "#5b3a8c", accent: "#f2c84b", shell: "#4c2f63", zip: "#e8c23f", lens: "#ff6a9a", sock: "#ffffff", sockTrim: "#e8c23f", shoe: shoe("blade", "#fff4d6", "#ffffff", "#8a3ffc", "#3b1d5e") } },
  { id: "Kenji", tall: 1.02, bmi: 21.5, pace: 455, skin: "#dba982", hair: "#17131a", head: "fade", mild: "long", low: "split", hatStyle: "cap", cold: "balaclava", shield: 1, up: 1, wear: { cap: "#a63d2a", capTrim: INK, mesh: 1, shellPrint: "raglan", shell2: "#d9cdb4", style: "plain", hoody: 1, top: "#dcd6c6", trim: "#8f8a7a", legs: "#a63d2a", accent: "#a63d2a", tights: INK, shell: "#a63d2a", zip: BONE, lens: "#ff9a3c", sock: INK, sockTrim: "#a63d2a", shoe: shoe("blade", "#e6ff4a", "#ffffff", "#1257d6", "#12131a") } },
  { id: "Lou", fem: 1, tall: .96, bmi: 26, pace: 585, skin: "#e9bfa2", hair: "#b9b4b0", head: "bob", mild: "tee", low: "shorts", hat: "cap", hatStyle: "visor", cold: "beanie", up: 1, wear: { print: "check", second: "#e6ead9", capTrim: "#d98f6a", shellPrint: "", shell2: "", pom: 1, style: "plain", boxy: 1, baggy: 1, top: "#9fb08f", trim: BONE, legs: "#4c5a48", accent: "#d98f6a", cap: BONE, cap2: "#4c5a48", shell: "#7fa08a", zip: "#d98f6a", lens: "#b0ff9a", sock: BONE, sockTrim: "#9fb08f", shoe: shoe("wedge", "#f4ffe2", "#ffffff", "#7bc043", "#2f5d3a") } },
];
/** What this person puts on for the hour: the advice, in their own taste. The same answer whoever is being followed. */
export const dress = (gear, who) => {
  const g = { ...gear }, i = CAST.indexOf(who), W = who.wear, mild = ["singlet", "tee"].includes(g.top), freezing = g.top === "jacket", hj = who.head === "hijab", bare = ["split", "shorts", "half"].includes(g.legs);
  if (mild) { g.top = who.mild; g.head = g.head || who.hat || ""; g.sleeves = g.sleeves && i % 3 === 0 && !W.boxy && g.top !== "long"; }
  if (bare) { g.legs = who.low ?? g.legs; g.liner = !!who.liner && g.legs === "shorts"; } else if (who.hardy && g.top === "long") g.legs = "split";
  if (g.legs === "tights") g.over = i % 3 === 1 || !!who.liner;
  if (g.top === "zip") { g.gaiter = i % 2 === 1; g.head = i % 3 === 1 ? who.cold : who.hat || "band"; }
  if (freezing) { g.gloves = g.gaiter = true; g.head = who.cold; }
  if (g.top === "long" && !hj && !mild) g.gloves = g.gloves && i % 2 === 0;
  if (g.shell && i % 4 === 3) g.shell = false;
  const shell = freezing || g.shell; g.hood = !hj && ((shell && !!who.up) || (g.top === "long" && !g.shell && !!W.hoody));
  if (hj || (g.hood && g.head !== "balaclava")) g.head = ""; if (g.hood && g.head === "balaclava") g.hood = false; if (g.hood) g.gaiter = false;
  g.shades = !g.lamp && (g.shades || (!!g.day && !!who.shield)) ;
  if (g.head === "balaclava" && !g.lamp) g.shades = true;
  if (i % 3 === 2) g.vest = false; if (i % 4 === 3) g.lamp = false; g.pack = false; // packs are not drawn in 3D
  return g;
};

const HAIR = { pony: "pony", fade: "short", full: "short", bun: "bun", hijab: "bald", locs: "braids", braid: "pony", afro: "curly", bob: "bob" };
/** The 3D body for a person in CAST. */
export const bodyOf = (w) => ({ fem: w.fem ? 1 : 0, tall: w.tall, girth: Math.max(-.002, (w.bmi - 23) * .00155), skin: w.skin, hair: w.hair, hairStyle: HAIR[w.head], brow: w.head === "hijab" ? "#1b1110" : w.hair, eye: w.id === "Freya" ? "#4f8fb8" : ["Theo", "Dre", "Nia"].includes(w.id) ? "#5a331a" : "#7a4a25" });
/** Turns dress() output into garments for Figure.wear. */
export function outfit(g, who, extra = {}) {
  const W = who.wear, jacket = g.top === "jacket", shell = jacket || g.shell, hj = who.head === "hijab", dark = (c) => c;
  const print = (k, second) => k && second ? { print: PRINT[k], second } : {}, base = { trim: W.ring ? W.trim : shade(W.top, .74), accent: W.trim, ...print(W.print, W.second), stripe: W.style === "hoops" || W.style === "grad" ? 1 : 0 };
  const top = shell ? { color: W.shell, trim: shade(W.shell, .8), ...print(W.shellPrint, W.shell2), accent: W.zip, zip: 1, sleeve: 1.9, puff: jacket ? .85 : .35, collar: 1.09, hem: -.02 }
    : { singlet: { ...base, color: W.top, armhole: .30, sleeve: .1, hem: .02 }, tee: { ...base, color: W.top, sleeve: W.boxy ? .72 : .58, puff: W.boxy ? .3 : 0, hem: 0 }, crop: { kind: "crop", color: W.top, hem: .44, armhole: .1 }, long: { ...base, stripe: 0, color: W.top, sleeve: 1.93, collar: hj || g.hood ? .55 : .84 }, zip: { color: W.top, trim: W.trim, accent: W.trim, zip: 1, sleeve: 1.93, collar: 1.08, puff: .18 } }[g.top];
  if (!shell && g.sleeves && ["singlet", "tee", "crop"].includes(g.top)) top.under = W.arms ?? W.accent;
  const legs = g.legs === "tights" ? { tight: 1.97, color: W.tights ?? W.legs, ...(g.over ? { loose: W.baggy ? .55 : .46, color: W.legs, under: W.tights ?? "#17181c", trim: W.trim } : {}) } : g.legs === "half" ? { tight: .72, color: W.legs } : g.liner ? { tight: .78, under: W.liner ?? "#17181c", loose: .5, color: W.legs, trim: W.legs, flare: W.baggy ? 1.2 : .9 } : { loose: g.legs === "split" ? .3 : W.baggy ? .62 : .46, color: W.legs, trim: W.trim, split: g.legs === "split", flare: W.baggy ? 1.2 : .9, stripe: g.legs === "split" };
  const S = W.shoe, head = hj ? { kind: "hijab", color: shell ? W.shell : W.top } : g.hood ? { kind: "hood", color: shell ? W.shell : W.top, trim: shell ? W.zip : W.trim } : { balaclava: { kind: "balaclava", color: "#1b1c22" }, beanie: { kind: "beanie", color: W.accent, trim: W.stripes ? BONE : shade(W.accent, .72), pom: W.pom, stripes: W.stripes }, band: { kind: "band", color: W.accent }, cap: { kind: "cap", style: who.hatStyle, color: W.cap ?? W.accent, panel: W.cap2, trim: W.capTrim ?? W.cap ?? W.accent, brim: who.hatStyle === "bucket" ? shade(W.cap, .72) : who.hatStyle === "back" ? W.cap : W.capTrim ?? W.cap2, badge: W.badge, mesh: W.mesh } }[g.head];
  return { top, bottom: legs, shoe: { upper: S.upper, foam: S.foam, pop: S.pop, ink: S.lace ?? S.ink }, sock: { color: W.sock, from: 1.7, trim: W.sockTrim ?? S.pop }, gloves: g.gloves ? { color: W.accent } : null, gaiter: g.gaiter && !hj ? { color: W.accent } : null, head, shades: g.shades ? { sheen: W.lens } : null, vest: g.vest, lamp: g.lamp, ...extra };
}
