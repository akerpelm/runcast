import { describe, expect, it } from "vitest";
import { frameWatch, SOFTEST } from "./keep-up";

/** Plays seconds of frames that take `ms` each and lists the advice that isn't "fine". The sharpness follows it, as in engine.js. */
function play(seconds: number, frameMs: (sharpness: number, i: number) => number) {
  const watch = frameWatch();
  const advice: string[] = [];
  let sharpness = 1, was = 1;
  for (let i = 0, t = 0; t < seconds * 1000; i++) {
    const ms = frameMs(sharpness, i);
    t += ms;
    const next = watch(ms, sharpness);
    if (next === "fine") continue;
    advice.push(next);
    if (next === "give-up") break;
    if (next === "soften") [was, sharpness] = [sharpness, Math.max(SOFTEST, sharpness - 0.15)];
    else sharpness = was;
  }
  return advice;
}

describe("frameWatch", () => {
  it("leaves a smooth road alone", () => {
    expect(play(60, () => 16.7)).toEqual([]);
  });
  it("softens until it is smooth", () => {
    expect(play(60, (sharpness) => (sharpness > 0.9 ? 25 : 16.7))).toEqual(["soften"]);
  });
  it("puts the pixels back when fewer didn't help, and keeps a steady 30 a second", () => {
    expect(play(60, () => 33.4)).toEqual(["soften", "sharpen"]);
  });
  it("gives up when it stays under 25 a second", () => {
    expect(play(60, () => 60).at(-1)).toBe("give-up");
    expect(play(60, (sharpness) => 200 * sharpness ** 4).at(-1)).toBe("give-up");
  });
  it("gives up within seconds when every frame is very slow", () => {
    expect(play(8, () => 600).at(-1)).toBe("give-up");
  });
  it("ignores a single long gap, such as a hidden tab", () => {
    expect(play(60, (_, i) => (i % 200 === 199 ? 5000 : 16.7))).toEqual([]);
  });
});
