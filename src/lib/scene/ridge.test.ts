import { describe, expect, it } from "vitest";
import { ridges, snowCover } from "./ridge";

describe("ridges", () => {
  it("draws three closed skylines across the full width", () => {
    const all = ridges(1200, 300);
    expect(all).toHaveLength(3);
    for (const r of all) expect(r.area).toMatch(/^M0 .*V300H0Z$/);
  });
  it("brings the snow line down as it gets colder", () => {
    expect(snowCover(60)).toBe(0);
    expect(snowCover(20)).toBe(0.5);
    expect(snowCover(-10)).toBe(1);
  });
});
