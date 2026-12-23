export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
/** The kit as short nouns, one per kind of garment, for drawing and labelling. */
export function pieces(kit) {
  const a = kit.accessories, has = (re) => a.some((x) => re.test(x)), t = kit.top, b = kit.bottom, out = [];
  out.push(/shell$|jacket/i.test(t) ? ["jacket", /insulated/i.test(t) ? "Insulated jacket" : "Jacket"] : /half-zip/i.test(t) ? ["zip", "Half-zip"] : /long-sleeve/i.test(t) ? ["long", "Long sleeve"] : /^singlet/i.test(t) ? ["singlet", "Singlet"] : ["tee", "T-shirt"]);
  out.push(/tights/i.test(b) && !/shorts/i.test(b) ? ["tights", /insulated/i.test(b) ? "Warm tights" : "Tights"] : ["shorts", /split/i.test(b) ? "Split shorts" : "Shorts"]);
  if (has(/balaclava/i)) out.push(["balaclava", "Balaclava"]); else if (has(/beanie/i)) out.push(["beanie", "Beanie"]); else if (has(/headband/i)) out.push(["band", "Headband"]); else if (has(/cap/i)) out.push(["cap", "Cap"]);
  if (has(/glove/i)) out.push(["gloves", "Gloves"]); if (has(/sunglasses/i)) out.push(["shades", "Sunglasses"]);
  if (has(/shell|water-resistant|wind-resistant/i) && !/shell|jacket/i.test(t)) out.push(["jacket", has(/rain|water/i) ? "Rain shell" : "Wind shell"]);
  if (has(/gaiter/i) && out.length < 6) out.push(["gaiter", "Neck gaiter"]); if (has(/vest/i)) out.push(["vest", "Hi-vis vest"]); if (has(/headlamp/i)) out.push(["lamp", "Headlamp"]);
  return out;
}
