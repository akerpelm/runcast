import type { DailyWeather } from "../weather";
import { computeHourScores, type ComputeBestWindowParams } from "../compute";

/** Costs beyond this read as equally bad, so one terrible hour doesn't squash the differences between good ones. */
const MAX_RANGE = 110;
/** A day whose hours differ by less than this many points is drawn as gentle, not exaggerated. */
const MIN_RANGE = 25;
/** The hour under way can still be run, but never stands above the best one ahead. */
const NOW_CEILING = 0.9;
/** Hours that are over: flat ground, because there is nothing left there to aim for. */
const OVER_HEIGHT = 0.05;

/**
 * Height of each hour, 0 (worst) to 1 (ideal), from the run scores. The best hour
 * ahead is always the day's summit, and how tall that summit is depends on how good
 * the hour really is, so a rough day is low hills and a great one a real peak.
 */
export function heightsForDay(scores: number[], firstAhead = 0, over = firstAhead): number[] {
  const ahead = scores.slice(firstAhead);
  const pool = ahead.length ? ahead : scores;
  const best = Math.min(...pool);
  const range = Math.min(MAX_RANGE, Math.max(MIN_RANGE, Math.max(...pool) - best));
  const summit = 0.35 + 0.65 * Math.exp(-Math.max(0, best) / 45);
  return scores.map((s, i) => {
    if (i < over) return OVER_HEIGHT;
    const height = summit * (1 - Math.min(1, Math.max(0, s - best) / range) ** 0.65);
    return i < firstAhead ? Math.min(height, summit * NOW_CEILING) : height;
  });
}

export type WeekEffort = {
  /** One continuous run of hours, starting at the first forecast hour. */
  values: number[];
  /** Index in `values` of midnight on each day in `days`. */
  dayStart: number[];
  /** Hours of the first day that are over. The one under way is not. */
  passed: number;
};

export function weekEffort(scoring: ComputeBestWindowParams, days: DailyWeather[], now: Date): WeekEffort {
  const { weather } = scoring;
  const heights = new Map<string, number>();
  let passed = 0;
  for (const d of weather.dailyAll) {
    const scores = [...computeHourScores({ ...scoring, selectedDayDate: d.date, availableDays: weather.dailyAll })];
    const firstAhead = scores.findIndex(([time]) => new Date(time) >= now);
    const started = firstAhead === -1 ? scores.length : firstAhead;
    const over = scores.filter(([time]) => new Date(time).getTime() + 3_600_000 <= now.getTime()).length;
    if (d.date === days[0]?.date) passed = over;
    const day = heightsForDay(scores.map(([, s]) => s), started, over);
    scores.forEach(([time], i) => heights.set(time, day[i] ?? 0));
  }
  const hourly = weather.hourly.filter((h) => heights.has(h.time));
  return {
    values: hourly.map((h) => heights.get(h.time) ?? 0),
    dayStart: days.map((d) => hourly.findIndex((h) => h.time.startsWith(d.date))).filter((i) => i >= 0),
    passed,
  };
}
