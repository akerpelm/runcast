import { describe, expect, it } from "vitest";
import type { HourlyWeather } from "../weather";
import { whyHour, worseThan } from "./why";

const NB = "\u00a0";
const hour = (h: number, windSpeed = 3) => ({ time: `2026-12-22T${String(h).padStart(2, "0")}:00`, windSpeed }) as HourlyWeather;
const best = { hour: hour(17), costs: [{ factor: "dark" as const, points: 12 }] };

describe("whyHour", () => {
  it("says what the best hour has going for it, and the catch", () => {
    expect(whyHour(best, best, true, "left today")).toBe(`Best hour left today: dry, calm and comfortable. The catch is darkness.`);
  });
  it("compares any other hour with the best, biggest difference first", () => {
    const lunch = { hour: hour(13), costs: [{ factor: "workday" as const, points: 24 }, { factor: "wind" as const, points: 5 }] };
    expect(whyHour(lunch, best, true, "left today")).toBe(`Not as good as 5${NB}PM: during work and windier.`);
  });
  it("doesn't invent a difference", () => {
    expect(whyHour({ hour: hour(18), costs: [{ factor: "dark", points: 14 }] }, best, true, "left today")).toBe(`About as good as 5${NB}PM.`);
  });
  it("says when an hour has gone", () => expect(whyHour({ hour: hour(9), costs: [] }, best, false, "left today")).toBe(`The best time left today is 5${NB}PM.`));
  it("only names what is worse than the best hour", () => expect(worseThan([{ factor: "dark", points: 15 }], [{ factor: "dark", points: 15 }])).toEqual([]));
});
