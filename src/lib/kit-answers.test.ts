import { describe, expect, it } from "vitest";
import type { FeedbackEntry } from "./feedback";
import { dueLook, kitShiftFrom, withLook, type Look } from "./kit-answers";

const now = new Date(2026, 11, 23, 9, 30);
const look = (date: string, hour: number) => ({ date, weather: { hour } }) as Look;
const answer = (clothingFeel: string, worn: Partial<FeedbackEntry> = {}) =>
  ({ clothingFeel, wornTop: null, wornBottom: null, recommended: { clothingTop: "T-shirt", clothingBottom: "Shorts" }, ...worn }) as FeedbackEntry;
const answers = (...feels: string[]) => feels.map((f) => answer(f));

describe("withLook", () => {
  it("keeps the last hour looked at each day", () => {
    expect(withLook([look("2026-12-23", 12)], look("2026-12-23", 17), now)).toEqual([look("2026-12-23", 17)]);
  });
  it("keeps this morning's run when the page is opened after it", () => {
    expect(withLook([look("2026-12-23", 7)], look("2026-12-23", 17), now)).toEqual([look("2026-12-23", 7)]);
  });
  it("ignores hours already over and days past tomorrow, and drops old looks", () => {
    expect(withLook([look("2026-12-20", 7)], look("2026-12-23", 6), now)).toEqual([]);
    expect(withLook([], look("2026-12-25", 7), now)).toEqual([]);
    expect(withLook([], look("2026-12-24", 7), now)).toHaveLength(1);
  });
});

describe("dueLook", () => {
  it("waits until the hour is over", () => {
    expect(dueLook([look("2026-12-23", 9)], [], now)).toBeNull();
    expect(dueLook([look("2026-12-23", 8)], [], now)).toEqual(look("2026-12-23", 8));
  });
  it("asks about the latest run, and nothing older than yesterday", () => {
    expect(dueLook([look("2026-12-22", 18), look("2026-12-23", 7)], [], now)).toEqual(look("2026-12-23", 7));
    expect(dueLook([look("2026-12-21", 18)], [], now)).toBeNull();
  });
  it("stays quiet when that day's run is already logged", () => {
    const logged = { ...answer("just-right"), date: "2026-12-23" };
    expect(dueLook([look("2026-12-23", 7)], [logged], now)).toBeNull();
    expect(dueLook([look("2026-12-23", 7)], [{ ...logged, clothingFeel: "didnt-run" }], now)).not.toBeNull();
  });
});

describe("kitShiftFrom", () => {
  it("needs a repeat before it moves", () => {
    expect(kitShiftFrom(answers("too-cold"))).toBe(0);
    expect(kitShiftFrom(answers("too-cold", "just-right", "too-cold"))).toBe(-5);
    expect(kitShiftFrom(answers("too-warm", "didnt-run", "too-warm"))).toBe(5);
  });
  it("ignores mixed answers and repeats far apart", () => {
    expect(kitShiftFrom(answers("too-cold", "too-warm", "too-cold"))).toBe(0);
    expect(kitShiftFrom(answers("too-cold", "just-right", "just-right", "just-right", "just-right", "too-cold"))).toBe(0);
  });
  it("settles, stops at 15 degrees and can come back", () => {
    expect(kitShiftFrom(answers("too-cold", "too-cold", "just-right", "just-right"))).toBe(-5);
    const veryCold = Array.from({ length: 20 }, () => answer("too-cold"));
    expect(kitShiftFrom(veryCold)).toBe(-15);
    expect(kitShiftFrom([...veryCold, ...answers("too-warm", "too-warm")])).toBe(-10);
    expect(kitShiftFrom(answers("too-cold", "too-cold", "too-warm", "too-warm"))).toBe(0);
  });
  it("skips runs in clothes we didn't pick", () => {
    const own = answer("too-cold", { wornTop: "Singlet" });
    expect(kitShiftFrom([own, own])).toBe(0);
    const ours = answer("too-cold", { wornTop: "T-shirt", wornBottom: "Shorts" });
    expect(kitShiftFrom([ours, ours])).toBe(-5);
  });
});
