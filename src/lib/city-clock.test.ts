import { expect, it } from "vitest";
import { cityNow } from "./city-clock";
import { getDayLabel, localDateStr } from "./display";

const romeAfternoon = new Date("2026-12-23T13:30:00Z");
const HOUR = 3600;

it("reads the city's own date and time", () => {
  const sydney = cityNow(11 * HOUR, romeAfternoon);
  expect(localDateStr(sydney)).toBe("2026-12-24");
  expect(sydney.getHours()).toBe(0);
  expect(sydney.getMinutes()).toBe(30);
  expect(localDateStr(cityNow(-10 * HOUR, romeAfternoon))).toBe("2026-12-23");
  expect(cityNow(5.5 * HOUR, romeAfternoon).getHours()).toBe(19);
});
it("lines up with forecast hours, which carry no time zone", () => {
  expect(cityNow(11 * HOUR, romeAfternoon) > new Date("2026-12-24T00:00")).toBe(true);
  expect(cityNow(11 * HOUR, romeAfternoon) < new Date("2026-12-24T01:00")).toBe(true);
});
it("names days by the city's date", () => {
  const now = cityNow(11 * HOUR, romeAfternoon);
  expect(getDayLabel("2026-12-24", now)).toBe("Today");
  expect(getDayLabel("2026-12-25", now)).toBe("Tomorrow");
});
it("falls back to the device clock without an offset", () => expect(cityNow(undefined, romeAfternoon)).toBe(romeAfternoon));
