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
const points = (h: HourlyConditions, factor: string, workday = false) => hourCosts(h, sun(h.time.slice(0, 10)), workday).find((c) => c.factor === factor)?.points ?? 0;
const pick = (hours: HourlyConditions[], day: string, workday: boolean, now = midnight(day)) => findBestWindow(hours, sun(day), { workday, now });
const plan = (hours: HourlyConditions[], day: string, workday: boolean, now?: Date) =>
  pick(hours, day, workday, now).ranked.map((w) => `${w.label} ${new Date(w.startHour).getHours()}`);

describe("hourCosts", () => {
  it("finds nothing against an ideal hour", () => expect(hourCosts(at(SAT, 12), sun(SAT), true)).toEqual([]));
  it("weighs rain by how much is coming, not just how likely", () => {
    const drizzle = points(at(SAT, 12, { precipProbability: 30, precipitation: 0 }), "rain");
    const downpour = points(at(SAT, 12, { precipProbability: 90, precipitation: 0.3 }), "rain");
    expect(drizzle).toBeLessThan(3);
    expect(downpour).toBeGreaterThan(40);
  });
  it("never lets a thunderstorm hour win on temperature", () => {
    const storm = hourlyRunScore(at(SAT, 12, { weatherCode: 95 }), sun(SAT), false);
    expect(storm).toBeGreaterThan(hourlyRunScore(at(SAT, 20, { temperature: 85, dewPoint: 65 }), sun(SAT), false));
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
  it("keeps weekday working hours clear, lunch less so, and leaves weekends alone", () => {
    expect(points(at(TUE, 10), "workday", true)).toBeGreaterThan(points(at(TUE, 12), "workday", true));
    expect(points(at(TUE, 7), "workday", true)).toBe(0);
    expect(points(at(TUE, 17), "workday", true)).toBe(0);
    expect(points(at(SAT, 10), "workday", true)).toBe(0);
    expect(points(at(TUE, 10), "workday", false)).toBe(0);
  });
});

describe("findBestWindow", () => {
  it("offers one time either side of work and one at lunch on a weekday", () => {
    const labels = pick(dayOf(TUE), TUE, true).ranked.map((w) => w.label);
    expect([...labels].sort()).toEqual(["After work", "Before work", "Lunch"]);
    expect(labels[0]).not.toBe("Lunch");
  });
  it("spreads weekend suggestions across the day", () => {
    expect(pick(dayOf(SAT), SAT, true).ranked.map((w) => w.label).sort()).toEqual(["Afternoon", "Evening", "Morning"]);
  });
  it("puts the best first, and it is the lowest score still ahead", () => {
    const hours = dayOf(TUE, (h) => ({ apparentTemperature: 30 + h }));
    const now = new Date(`${TUE}T12:08`);
    const { ranked } = pick(hours, TUE, true, now);
    const ahead = hours.filter((h) => new Date(h.time) >= now).map((h) => hourlyRunScore(h, sun(TUE), true));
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
