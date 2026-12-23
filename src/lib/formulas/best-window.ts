export type HourlyConditions = {
  time: string; // ISO datetime, local to the forecast
  temperature: number; // °F
  apparentTemperature: number; // °F
  dewPoint: number; // °F
  windSpeed: number; // mph
  windGust: number; // mph
  precipProbability: number; // 0-100
  precipitation: number; // inches in the hour
  snowfall: number;
  uvIndex: number;
  visibility: number; // metres
  weatherCode: number; // WMO
  aqi?: number; // US AQI, when known
  iceRisk: "NONE" | "LOW" | "MODERATE" | "HIGH";
};

export type Factor =
  | "cold" | "heat" | "wind" | "rain" | "snow" | "storm" | "sun" | "air" | "fog" | "dark" | "ice" | "night";

/** What one thing costs an hour, in points. An hour's score is the sum of its costs. */
export type Cost = { factor: Factor; points: number };

export type RankedWindow = {
  startHour: string;
  endHour: string;
  score: number;
  summary: string;
  /** When it falls in the runner's day: "Before work", "Lunch", "Evening". */
  label: string;
  /** Falls in weekday working hours that the runner asked to plan around. */
  duringWork: boolean;
};

export type BestWindowResult = {
  startHour: string;
  endHour: string;
  score: number;
  summary: string;
  /** The hour to open on: the best one, or the best one outside work when planning around it. */
  suggested: string;
  /** Best first, then the best of each other part of the day. */
  ranked: RankedWindow[];
};

export type Sun = { sunrise: string; sunset: string };

const MINUTE = 60_000;
/** Bright enough to run by for about this long either side of sunrise and sunset. */
const TWILIGHT_MIN = 30;
const METRES_PER_MILE = 1609;

/** Share of the hour that is properly dark, so a run that sets off at sunset counts as mostly dark. */
function darkShare(time: string, sun: Sun): number {
  const start = new Date(time).getTime();
  const end = start + 60 * MINUTE;
  const light = Math.min(end, new Date(sun.sunset).getTime() + TWILIGHT_MIN * MINUTE) - Math.max(start, new Date(sun.sunrise).getTime() - TWILIGHT_MIN * MINUTE);
  return 1 - Math.min(1, Math.max(0, light / (60 * MINUTE)));
}

/** Unsocial hours, by clock hour: builds from a late evening to the dead of night, then eases toward an early alarm. */
const NIGHT: Record<number, number> = { 21: 6, 22: 18, 23: 34, 0: 50, 1: 62, 2: 70, 3: 64, 4: 44, 5: 14 };
/** A 9 to 5 with time to get there. */
const WORK = { from: 8, to: 17 };

function isWeekday(time: string): boolean {
  const day = new Date(time).getDay();
  return day >= 1 && day <= 5;
}

/** Everything that counts against an hour, biggest first. One point is roughly one degree of discomfort. */
export function hourCosts(h: HourlyConditions, sun: Sun): Cost[] {
  const hour = new Date(h.time).getHours();
  const over = (value: number, from: number, each: number) => Math.max(0, value - from) * each;

  // Likelihood times consequence: a 30% chance of a few drops is a shrug, a 90% chance of a downpour isn't.
  const wet = (h.precipProbability / 100) * (8 + 40 * Math.min(1, h.precipitation / 0.1));
  const miles = h.visibility / METRES_PER_MILE;
  const ice = { NONE: 0, LOW: 5, MODERATE: 20, HIGH: 40 }[h.iceRisk];
  const aqi = h.aqi ?? 0;

  const points: Record<Factor, number> = {
    cold: over(45, h.apparentTemperature, 1),
    // Temperature plus dew point over 100 is where the pace tables start slowing you down.
    heat: over(h.temperature, 60, 1) + (h.temperature > 60 ? over(h.temperature + h.dewPoint, 100, 0.5) : 0),
    wind: over(h.windSpeed, 8, 1) + over(h.windGust, 20, 0.5),
    rain: h.snowfall > 0 ? 0 : wet,
    snow: h.snowfall > 0 ? wet : 0,
    storm: h.weatherCode >= 95 ? 100 : 0,
    sun: over(h.uvIndex, 3, 2.5),
    air: over(aqi, 50, 0.3) + (aqi > 150 ? 40 : 0),
    fog: miles < 0.5 ? 30 : miles < 1 ? 10 : miles < 3 ? 5 : 0,
    dark: darkShare(h.time, sun) * 15,
    ice,
    night: NIGHT[hour] ?? 0,
  };
  return (Object.entries(points) as [Factor, number][])
    .filter(([, p]) => p > 0)
    .map(([factor, p]) => ({ factor, points: p }))
    .sort((a, b) => b.points - a.points);
}

/** Lower is better. */
export function hourlyRunScore(h: HourlyConditions, sun: Sun): number {
  return hourCosts(h, sun).reduce((sum, c) => sum + c.points, 0);
}

type Part = { label: string; from: number; to: number; offer: boolean };
const WORKDAY_PARTS: Part[] = [
  { label: "Overnight", from: 0, to: 5, offer: false },
  { label: "Before work", from: 5, to: 8, offer: true },
  { label: "Morning", from: 8, to: 12, offer: false },
  { label: "Lunch", from: 12, to: 14, offer: false },
  { label: "Afternoon", from: 14, to: 17, offer: false },
  { label: "After work", from: 17, to: 22, offer: true },
  { label: "Late night", from: 22, to: 24, offer: false },
];
const FREE_PARTS: Part[] = [
  { label: "Overnight", from: 0, to: 5, offer: false },
  { label: "Morning", from: 5, to: 11, offer: true },
  { label: "Afternoon", from: 11, to: 17, offer: true },
  { label: "Evening", from: 17, to: 22, offer: true },
  { label: "Late night", from: 22, to: 24, offer: false },
];

/** An alternative this much worse than the best isn't worth offering. */
const WORTH_OFFERING = 45;
/** Hours apart two suggestions must be to count as different plans. */
const MIN_GAP = 2;

/**
 * The best hour still ahead, then the best hour in each other part of the day,
 * so the suggestions suit different schedules instead of clustering together.
 * Planning around work never changes which hour is best, only which others are offered and where the page opens.
 */
export function findBestWindow(
  hourly: HourlyConditions[],
  sun: Sun,
  { workday, now = new Date(), formatTemp = (f: number) => `${Math.round(f)}°F` }: { workday: boolean; now?: Date; formatTemp?: (f: number) => string },
): BestWindowResult {
  const ahead = hourly
    .filter((h) => new Date(h.time) >= now)
    .map((h) => ({ h, hour: new Date(h.time).getHours(), score: hourlyRunScore(h, sun) }))
    .sort((a, b) => a.score - b.score); // stable, so ties go to the earlier hour
  const best = ahead[0];
  if (!best) return { startHour: "", endHour: "", score: Infinity, summary: "No forecast data available", suggested: "", ranked: [] };

  const atWork = workday && isWeekday(best.h.time);
  const isWork = (hour: number) => atWork && hour >= WORK.from && hour < WORK.to;
  // The first hour after work is worth offering even right next to a best hour at work.
  const gap = isWork(best.hour) ? 1 : MIN_GAP;
  const parts = atWork ? WORKDAY_PARTS : FREE_PARTS;
  const partOf = (hour: number) => parts.find((p) => hour >= p.from && hour < p.to);
  const others = parts
    .filter((p) => p.offer && p !== partOf(best.hour))
    .flatMap((p) => ahead.find((x) => partOf(x.hour) === p && Math.abs(x.hour - best.hour) >= gap) ?? [])
    .filter((x) => x.score <= best.score + WORTH_OFFERING)
    .sort((a, b) => a.score - b.score);

  const ranked = [best, ...others].map(({ h, hour, score }) => ({
    startHour: h.time,
    endHour: new Date(new Date(h.time).getTime() + 60 * MINUTE).toISOString(),
    score,
    summary: buildSummary(h, sun, formatTemp),
    label: partOf(hour)?.label ?? "",
    duringWork: isWork(hour),
  }));
  const [first] = ranked;
  const suggested = ranked.find((w) => !w.duringWork) ?? first;
  return { startHour: first?.startHour ?? "", endHour: first?.endHour ?? "", score: best.score, summary: first?.summary ?? "", suggested: suggested?.startHour ?? "", ranked };
}

function buildSummary(h: HourlyConditions, sun: Sun, formatTemp: (f: number) => string): string {
  const wind = h.windSpeed < 5 ? "calm" : h.windSpeed < 10 ? "light wind" : h.windSpeed < 20 ? "moderate wind" : "strong wind";
  const dark = darkShare(h.time, sun);
  return [formatTemp(h.temperature), wind, dark === 0 ? "daylight" : dark < 0.75 ? "half light" : "after dark"].join(", ");
}
