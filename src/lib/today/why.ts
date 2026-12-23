import type { Cost, Factor } from "../formulas/best-window";
import type { HourlyWeather } from "../weather";
import { hourLabel } from "./model";

/** Differences smaller than this don't change how a run feels. */
const NOTICEABLE = 3;

const WORSE: Record<Factor, string> = {
  cold: "colder", heat: "hotter", wind: "windier", rain: "more likely to rain", snow: "more likely to snow", storm: "thunderstorms",
  sun: "stronger sun", air: "worse air", fog: "poor visibility", dark: "darker", ice: "icier", night: "an unsocial hour", workday: "during work",
};
const CATCH: Record<Factor, string> = {
  cold: "the cold", heat: "the heat", wind: "the wind", rain: "a chance of rain", snow: "a chance of snow", storm: "thunderstorms",
  sun: "strong sun", air: "air quality", fog: "poor visibility", dark: "darkness", ice: "ice risk", night: "the hour", workday: "the workday",
};

const list = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);
const pointsFor = (costs: Cost[], factor: Factor) => costs.find((c) => c.factor === factor)?.points ?? 0;

/** What makes an hour worse than the best one, biggest first. */
export function worseThan(costs: Cost[], best: Cost[]): string[] {
  return costs
    .map((c) => ({ factor: c.factor, gap: c.points - pointsFor(best, c.factor) }))
    .filter((c) => c.gap >= NOTICEABLE)
    .sort((a, b) => b.gap - a.gap)
    .map((c) => WORSE[c.factor]);
}

/** What the best hour has going for it. */
export function strengths(hour: HourlyWeather, costs: Cost[]): string[] {
  const free = (...factors: Factor[]) => factors.every((f) => pointsFor(costs, f) < NOTICEABLE);
  return [
    free("rain", "snow", "storm") && "dry",
    free("wind") && (hour.windSpeed < 5 ? "calm" : "little wind"),
    free("cold", "heat") && "comfortable",
    free("dark") && "in daylight",
  ].filter((s) => s !== false);
}

type Subject = { hour: HourlyWeather; costs: Cost[] };

/** Why this hour sits where it does. Reads under a headline that already names the hour. */
export function whyHour({ hour, costs }: Subject, best: Subject | null, ahead: boolean, scope: string): string {
  if (!best) return "";
  if (!ahead) return `The best time left today is ${hourLabel(best.hour.time)}.`;
  if (best.hour.time === hour.time) {
    const good = strengths(hour, costs);
    const catches = costs.filter((c) => c.points >= NOTICEABLE).slice(0, 2).map((c) => CATCH[c.factor]);
    return `Best hour ${scope}${good.length ? `: ${list(good)}` : ""}.${catches.length ? ` The catch is ${list(catches)}.` : ""}`;
  }
  const worse = worseThan(costs, best.costs).slice(0, 3);
  const bestLabel = hourLabel(best.hour.time);
  return worse.length ? `Not as good as ${bestLabel}: ${list(worse)}.` : `About as good as ${bestLabel}.`;
}
