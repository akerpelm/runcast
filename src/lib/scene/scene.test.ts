import { describe, expect, it } from "vitest";
import { heightsForDay } from "./effort";
import { lightFor, SKY_INK_DAY, SKY_INK_NIGHT, type Rgb } from "./light";
import { buildHeights, RIDGE } from "./terrain";

const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe("heightsForDay", () => {
  it("makes the best hour ahead the only summit", () => {
    const h = heightsForDay([2, 5, 9, 6, 30, 80], 2, 1);
    expect(Math.max(...h)).toBe(h[3]);
    // The hour under way is still ground you can use, just never the summit.
    expect(h[1]).toBeGreaterThan(h[4] ?? 1);
  });
  it("flattens hours that are over, below every hour still worth choosing", () => {
    const h = heightsForDay([0, 0, 0, 30, 6, 24], 3);
    expect(Math.max(...h.slice(0, 3))).toBeLessThan(Math.min(h[4] ?? 0, h[5] ?? 0));
  });
  it("gives a kind day a taller summit than a rough one", () => {
    expect(Math.max(...heightsForDay([0, 10, 30]))).toBeGreaterThan(Math.max(...heightsForDay([60, 70, 90])));
  });
  it("doesn't turn a near-even day into cliffs", () => {
    const h = heightsForDay([10, 11, 12]);
    expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.2);
  });
  it("ranks heights in the opposite order to the costs", () => {
    const scores = [40, 3, 17, 90, 8];
    const h = heightsForDay(scores);
    const order = (v: number[]) => v.map((_, i) => i).sort((x, y) => (v[x] ?? 0) - (v[y] ?? 0));
    expect(order(h)).toEqual(order(scores).reverse());
  });
});

describe("buildHeights", () => {
  const values = Array.from({ length: 48 }, (_, i) => (i === 13 ? 0.95 : 0.1 + 0.6 * Math.abs(Math.sin(i))));
  const heights = buildHeights({ values, dayStart: [0, 24], passed: 0 });
  // Texture layout: 10 columns an hour from hour -36, 40 rows a day from day -1.
  const crest = (hour: number) => (heights[40 * 961 + (hour + 36) * 10] ?? 0) / RIDGE;

  it("draws every hour of the crest at exactly its own height", () => {
    for (let h = 0; h < 24; h++) expect(crest(h)).toBeCloseTo(values[h] ?? 0, 5);
  });
  it("has no point on the crest higher than the best hour", () => {
    for (let h = 0; h <= 23; h += 0.1) expect(crest(Math.round(h * 10) / 10)).toBeLessThanOrEqual(crest(13) + 1e-6);
  });
});

describe("lightFor", () => {
  const at = (h: number, cloudCover = 0) =>
    lightFor({ time: `2026-12-22T${String(h).padStart(2, "0")}:00`, sunrise: "2026-12-22T07:16", sunset: "2026-12-22T16:32", cloudCover });

  it("keeps verdict text at AA on every hour's sky, clear or overcast", () => {
    for (let h = 0; h < 24; h++) {
      for (const cloud of [0, 50, 100]) {
        const l = at(h, cloud);
        const ink = l.isDay ? SKY_INK_DAY : SKY_INK_NIGHT;
        expect(contrast(ink, l.skyTop)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(ink, l.skyHorizon)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it("moves the sun from the morning side to the evening side", () => {
    expect(at(8).direction[0]).toBeLessThan(0);
    expect(at(15).direction[0]).toBeGreaterThan(0);
  });
  it("uses night light outside sunrise and sunset", () => {
    expect(at(3).isDay).toBe(false);
    expect(at(21).isDay).toBe(false);
    expect(at(12).isDay).toBe(true);
  });
});
