import { describe, expect, it } from "vitest";
import type { HourlyWeather } from "@/lib/weather";
import { snowOnGround, stillOf, sunAltitude } from "./view";

const deg = (rad: number) => (rad * 180) / Math.PI;

describe("sunAltitude", () => {
  const brooklyn = { sunrise: "2026-12-23T07:17", sunset: "2026-12-23T16:32" };
  it("is low at a winter noon in Brooklyn and below the horizon at night", () => {
    expect(deg(sunAltitude(40.7, "2026-12-23T11:00", brooklyn))).toBeGreaterThan(24);
    expect(deg(sunAltitude(40.7, "2026-12-23T11:00", brooklyn))).toBeLessThan(27);
    expect(sunAltitude(40.7, "2026-12-23T22:00", brooklyn)).toBeLessThan(-0.3);
  });
  it("is high at a summer noon in Sydney", () => {
    expect(deg(sunAltitude(-33.9, "2026-12-23T12:00", { sunrise: "2026-12-23T05:41", sunset: "2026-12-23T20:06" }))).toBeGreaterThan(75);
  });
  it("crosses the horizon near sunrise", () => {
    expect(Math.abs(deg(sunAltitude(40.7, "2026-12-23T07:00", brooklyn)))).toBeLessThan(4);
  });
  it("stays down all day in a polar night", () => {
    const polar = { sunrise: "2026-12-23T00:00", sunset: "2026-12-23T00:00" };
    for (const h of ["03", "12", "20"]) expect(sunAltitude(69.6, `2026-12-23T${h}:00`, polar)).toBeLessThan(0.02);
  });
});

describe("snowOnGround", () => {
  const day = (snow: number[], temperature: (h: number) => number) =>
    Array.from({ length: 30 }, (_, h) => ({ time: `t${h}`, snowfall: snow.includes(h) ? 0.5 : 0, temperature: temperature(h) }));
  it("is true while snow falls and stays true in the cold", () => {
    expect(snowOnGround(day([4], () => 25), "t4")).toBe(true);
    expect(snowOnGround(day([4], () => 25), "t12")).toBe(true);
  });
  it("ends once it has been warm enough to melt", () => {
    expect(snowOnGround(day([4], (h) => (h > 8 ? 40 : 30)), "t12")).toBe(false);
  });
  it("is false on a cold, dry day and before the snow", () => {
    expect(snowOnGround(day([], () => 10), "t12")).toBe(false);
    expect(snowOnGround(day([20], () => 10), "t12")).toBe(false);
  });
});

describe("stillOf", () => {
  const at = (alt: number, { cloudCover = 0, precipitation = 0, snow = false } = {}) =>
    stillOf({ sun: { alt }, snow, raw: { cloudCover, precipitation } as HourlyWeather });
  it("follows the sun on a clear day", () => {
    expect([0.6, 0.1, -0.3].map((alt) => at(alt))).toEqual(["sun", "low", "night"]);
  });
  it("puts weather before the sun", () => {
    expect(at(0.1, { cloudCover: 90 })).toBe("cloud");
    expect(at(0.6, { cloudCover: 90, precipitation: 0.1 })).toBe("rain");
    expect(at(0.6, { precipitation: 0.1, snow: true })).toBe("snow");
  });
  it("has wet and snowy nights", () => {
    expect(at(-0.3, { precipitation: 0.1 })).toBe("rain-night");
    expect(at(-0.3, { snow: true })).toBe("snow-night");
    expect(at(-0.3, { cloudCover: 90 })).toBe("night");
  });
});
