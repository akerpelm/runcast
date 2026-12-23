import { describe, expect, it } from "vitest";
import { findBestWindow, hourCosts, hourlyRunScore, type HourlyConditions } from "./best-window";

// 2026-12-22 is a Tuesday, 2026-12-26 a Saturday.
const TUE = "2026-12-22";
const SAT = "2026-12-26";
const sun = (day: string) => ({ sunrise: `${day}T07:16`, sunset: `${day}T16:42` });
const at = (day: string, hour: number, patch: Partial<HourlyConditions> = {}): HourlyConditions => ({
  time: `${day}T${String(hour).padStart(2, "0")}:00`, temperature: 50, apparentTemperature: 50, dewPoint: 35, windSpeed: 3, windGust: 6,
  precipProbability: 0, precipitation: 0, snowfall: 0, uvIndex: 1, visibility: 16000, weatherCode: 1, iceRisk: "NONE", ...patch,
});
const dayOf = (day: string, patch: (hour: number) => Partial<HourlyConditions> = () => ({})) => Array.from({ length: 24 }, (_, h) => at(day, h, patch(h)));
const midnight = (day: string) => new Date(`${day}T00:00`);
const points = (h: HourlyConditions, factor: string) => hourCosts(h, sun(h.time.slice(0, 10))).find((c) => c.factor === factor)?.points ?? 0;
const pick = (hours: HourlyConditions[], day: string, workday: boolean, now = midnight(day)) => findBestWindow(hours, sun(day), { workday, now });
const plan = (hours: HourlyConditions[], day: string, workday: boolean, now?: Date) =>
  pick(hours, day, workday, now).ranked.map((w) => `${w.label} ${new Date(w.startHour).getHours()}`);

describe("hourCosts", () => {
  it("finds nothing against an ideal hour", () => expect(hourCosts(at(SAT, 12), sun(SAT))).toEqual([]));
  it("weighs rain by how much is coming, not just how likely", () => {
    const drizzle = points(at(SAT, 12, { precipProbability: 30, precipitation: 0 }), "rain");
    const downpour = points(at(SAT, 12, { precipProbability: 90, precipitation: 0.3 }), "rain");
    expect(drizzle).toBeLessThan(3);
    expect(downpour).toBeGreaterThan(40);
  });
  it("never lets a thunderstorm hour win on temperature", () => {
    const storm = hourlyRunScore(at(SAT, 12, { weatherCode: 95 }), sun(SAT));
    expect(storm).toBeGreaterThan(hourlyRunScore(at(SAT, 20, { temperature: 85, dewPoint: 65 }), sun(SAT)));
  });
  it("counts dirty air and fog", () => {
    expect(points(at(SAT, 12, { aqi: 160 }), "air")).toBeGreaterThan(60);
    expect(points(at(SAT, 12, { aqi: 40 }), "air")).toBe(0);
    expect(points(at(SAT, 12, { visibility: 400 }), "fog")).toBe(30);
  });
  it("charges for the share of the run that is dark", () => {
    expect(points(at(SAT, 15), "dark")).toBe(0);
    expect(points(at(SAT, 17), "dark")).toBeGreaterThan(points(at(SAT, 16), "dark"));
    expect(points(at(SAT, 19), "dark")).toBe(15);
  });
});

describe("findBestWindow", () => {
  it("picks the same best hour whether or not you plan around work", () => {
    const hours = dayOf(TUE, (h) => ({ apparentTemperature: h === 13 ? 45 : 25 }));
    const [on, off] = [pick(hours, TUE, true), pick(hours, TUE, false)];
    expect(on.startHour).toBe(`${TUE}T13:00`);
    expect(on.startHour).toBe(off.startHour);
    expect(on.score).toBe(off.score);
  });
  it("offers and opens on times outside work, with the best still first", () => {
    const { ranked, suggested } = pick(dayOf(TUE, (h) => ({ apparentTemperature: h === 13 ? 45 : 35 })), TUE, true);
    expect(ranked.map((w) => w.duringWork)).toEqual([true, false, false]);
    expect(ranked.slice(1).map((w) => w.label).sort()).toEqual(["After work", "Before work"]);
    expect(suggested).toBe(ranked[1]?.startHour);
  });
  it("opens on the best hour when work isn't in the way", () => {
    const mild = dayOf(TUE, (h) => ({ apparentTemperature: h === 13 ? 45 : 35 }));
    const evening = dayOf(TUE, (h) => ({ apparentTemperature: h === 18 ? 45 : 20 }));
    for (const r of [pick(mild, TUE, false), pick(evening, TUE, true), pick(dayOf(SAT), SAT, true)]) {
      expect(r.suggested).toBe(r.startHour);
      expect(r.ranked[0]?.duringWork).toBe(false);
    }
  });
  it("offers 5 PM when the best hour is 4 PM at work", () => {
    const r = pick(dayOf(TUE, (h) => ({ apparentTemperature: h === 16 ? 45 : h > 16 ? 60 - h : 20 })), TUE, true);
    expect(r.startHour).toBe(`${TUE}T16:00`);
    expect(r.suggested).toBe(`${TUE}T17:00`);
  });
  it("falls back to the best hour when nothing outside work is worth offering", () => {
    const r = pick(dayOf(TUE, (h) => (h < 8 || h >= 17 ? { weatherCode: 95 } : {})), TUE, true);
    expect(r.ranked).toHaveLength(1);
    expect(r.suggested).toBe(r.startHour);
  });
  it("spreads weekend suggestions across the day", () => {
    expect(pick(dayOf(SAT), SAT, true).ranked.map((w) => w.label).sort()).toEqual(["Afternoon", "Evening", "Morning"]);
  });
  it("puts the best first, and it is the lowest score still ahead", () => {
    const hours = dayOf(TUE, (h) => ({ apparentTemperature: 30 + h }));
    const now = new Date(`${TUE}T12:08`);
    const { ranked } = pick(hours, TUE, true, now);
    const ahead = hours.filter((h) => new Date(h.time) >= now).map((h) => hourlyRunScore(h, sun(TUE)));
    expect(ranked[0]?.score).toBe(Math.min(...ahead));
  });
  it("skips the hour already under way", () => {
    expect(plan(dayOf(TUE), TUE, true, new Date(`${TUE}T12:08`))).not.toContain("Lunch 12");
  });
  it("won't suggest running into a storm just to fill a slot", () => {
    const hours = dayOf(TUE, (h) => (h >= 17 ? { weatherCode: 95 } : {}));
    expect(pick(hours, TUE, true).ranked.map((w) => w.label)).not.toContain("After work");
  });
  it("lets lunch win when it is much the better run", () => {
    const hours = dayOf(TUE, (h) => ({ apparentTemperature: h === 12 || h === 13 ? 45 : 8 }));
    expect(pick(hours, TUE, true).ranked[0]?.label).toBe("Lunch");
  });
  it("has nothing to offer once the day is over", () => {
    expect(pick(dayOf(TUE), TUE, true, new Date(`${TUE}T23:30`)).ranked).toEqual([]);
  });
});
