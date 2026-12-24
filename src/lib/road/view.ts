import { paceForDisplay, paceUnit } from "@/lib/display";
import { formatPace } from "@/lib/formulas/pace";
import type { ClothingRec } from "@/lib/formulas/clothing";
import { EFFORTS } from "@/lib/state";
import { hourLabel, shortHour } from "@/lib/today/model";
import type { DailyWeather, HourlyWeather } from "@/lib/weather";
import type { TodayView } from "@/components/today/today-context";

/** Everything the road needs to draw one hour. */
export type RoadView = {
  time: string;
  hourIndex: number;
  hours: { short: string; passed: boolean; band: number | undefined; best: boolean }[];
  kit: ClothingRec;
  raw: HourlyWeather;
  /** Snow is falling, or fell recently and has had no chance to melt. */
  snow: boolean;
  sun: { alt: number };
  /** Hours after midnight. */
  sunrise: number;
  sunset: number;
  paces: { on: boolean; base: string; adjusted: string }[];
  unit: string;
};

const inHours = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() + d.getMinutes() / 60;
};

/** Sun height in radians, mid-hour. Solar noon comes from sunrise and sunset, so no time zone is needed. */
export function sunAltitude(latitude: number, time: string, daily: Pick<DailyWeather, "sunrise" | "sunset">): number {
  const up = inHours(daily.sunrise);
  const down = inHours(daily.sunset);
  // Polar days and nights have no sunrise to measure from.
  const noon = down - up > 0.1 ? (up + down) / 2 : 12;
  const [year, month, day] = time.slice(0, 10).split("-").map(Number) as [number, number, number];
  const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86_400_000 + 1;
  const tilt = (-23.44 * Math.PI) / 180 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
  const lat = (latitude * Math.PI) / 180;
  const turn = ((inHours(time) + 0.5 - noon) * 15 * Math.PI) / 180;
  return Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn));
}

const LASTS = 24;
const MELTS_F = 34;

export function snowOnGround(hourly: Pick<HourlyWeather, "time" | "snowfall" | "temperature">[], time: string): boolean {
  const at = hourly.findIndex((h) => h.time === time);
  for (let i = at; i >= 0 && i > at - LASTS; i--) {
    const h = hourly[i];
    if (!h) return false;
    if (h.snowfall > 0) return true;
    if (h.temperature > MELTS_F) return false;
  }
  return false;
}

export function roadView(view: TodayView): RoadView {
  const { b, bw, prefs, weather, hours, hourIndex, bands, location } = view;
  const byEffort = new Map(b.adjustedPaces.map((p) => [p.effort, p.adjusted]));
  return {
    time: hourLabel(b.hour.time),
    hourIndex,
    hours: hours.map((h) => ({ short: shortHour(h.time), passed: !bands.has(h.time), band: bands.get(h.time), best: h.time === bw.startHour })),
    kit: b.clothing,
    raw: b.hour,
    snow: snowOnGround(weather.hourly, b.hour.time),
    sun: { alt: sunAltitude(location.latitude, b.hour.time, b.daily) },
    sunrise: inHours(b.daily.sunrise),
    sunset: inHours(b.daily.sunset),
    paces: EFFORTS.map((e) => {
      const adjusted = byEffort.get(e) ?? "";
      return {
        on: e === prefs.effort,
        base: prefs.paces[e] > 0 ? formatPace(paceForDisplay(prefs.paces[e], prefs.metric)) : "",
        adjusted: /\d:\d\d/.test(adjusted) ? adjusted : "",
      };
    }),
    unit: paceUnit(prefs.metric),
  };
}

export type Still = "sun" | "low" | "cloud" | "rain" | "snow" | "night" | "rain-night" | "snow-night";

const LOW_SUN = 0.2; // radians, about 11 degrees

/** Which photograph of the road shows this hour. scripts/shoot-road.mjs takes them. */
export function stillOf({ snow, raw, sun }: Pick<RoadView, "snow" | "raw" | "sun">): Still {
  const wet = raw.precipitation > 0;
  if (sun.alt < -0.05) return snow ? "snow-night" : wet ? "rain-night" : "night";
  if (snow) return "snow";
  if (wet) return "rain";
  if (raw.cloudCover > 60) return "cloud";
  return sun.alt < LOW_SUN ? "low" : "sun";
}
