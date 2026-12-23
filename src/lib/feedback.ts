/**
 * Feedback module — extracted from app.ts.
 * Run-log storage and sync helpers. The UI lives in components/today/log-sheet.tsx.
 */

// ─── Types ───────────────────────────────────────────────────────────────────
export interface FeedbackEntry {
  id: string;
  anonId: string;
  timestamp: string;
  date: string;
  location: string;
  lat: number | null;
  lng: number | null;
  synced: boolean;
  weather: {
    hour: number;
    tempF: number;
    feelsLikeF: number;
    dewPointF: number;
    humidity: number;
    windMph: number;
    gustsMph: number;
    precipProb: number;
    precipIn: number;
    cloudCover: number;
    uvIndex: number;
    weatherCode: number;
    visibility: number;
    sunrise: string;
    sunset: string;
  };
  aqiForHour: number | null;
  recommended: {
    runType: string;
    clothingTop: string;
    clothingBottom: string;
    accessories: string[];
    paceAdjustMin: number;
    paceAdjustMax: number;
    paceAdjustType: string;
    bestWindowStart: string;
    bestWindowEnd: string;
    iceRisk: string;
  };
  prefs: {
    effort: string;
    runsHot: boolean;
    basePace: number;
  };
  clothingFeel: string | null;
  effortLevel: string | null;
  shoes: string | null;
  wornTop: string | null;
  wornBottom: string | null;
}

export interface FeedbackState {
  feedbackWornTop: string | null;
  feedbackWornBottom: string | null;
  feedbackWornConfirmed: boolean; // user confirmed or changed what they wore
  feedbackWornEditing: boolean;   // user clicked "Change" to pick different clothing
  feedbackClothing: string | null;
  feedbackEffortLevel: string | null;
  feedbackShoes: string | null;
  feedbackShoesOther: boolean; // text input revealed via "Other..." pill
  feedbackOpen: boolean;
  feedbackSubmitted: boolean;
}

/** Minimal briefing data needed by feedback to save entries */
export interface FeedbackBriefing {
  hour: {
    time: string;
    temperature: number;
    apparentTemperature: number;
    dewPoint: number;
    humidity: number;
    windSpeed: number;
    windGusts: number;
    precipProbability: number;
    precipitation: number;
    cloudCover: number;
    uvIndex: number;
    weatherCode: number;
    visibility: number;
  };
  aqiForHour: number | undefined;
  runType: { type: string };
  clothing: { top: string; bottom: string; accessories: string[] };
  paceAdjustment: { min: number; max: number; type: string };
  iceRisk: { risk: string };
}

/** Context from app state needed to save a feedback entry */
export interface FeedbackContext {
  locationName: string;
  lat: number | null;
  lng: number | null;
  selectedEffort: string;
  runsHot: boolean;
  basePace: number;
  bestWindowStart: string;
  bestWindowEnd: string;
  sunrise: string;
  sunset: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────
export const LS_FEEDBACK = "runcast-feedback";
export const LS_FEEDBACK_DISMISSED = "runcast-feedback-dismissed";
export const LS_ANON_ID = "runcast-anon-id";
export const LS_SHOES = "runcast-shoes";

// ─── Shoe History ────────────────────────────────────────────────────────────
interface ShoeEntry { name: string; lastUsed: string }

export function getShoeHistory(): ShoeEntry[] {
  try {
    const raw = localStorage.getItem(LS_SHOES);
    if (!raw) return [];
    const shoes = JSON.parse(raw) as ShoeEntry[];
    return shoes.sort((a, b) => b.lastUsed.localeCompare(a.lastUsed)).slice(0, 6);
  } catch { return []; }
}

export function saveShoeToHistory(name: string): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  let shoes: ShoeEntry[] = [];
  try {
    const raw = localStorage.getItem(LS_SHOES);
    if (raw) shoes = JSON.parse(raw);
  } catch { /* ignore */ }
  const existing = shoes.findIndex(s => s.name.toLowerCase() === trimmed.toLowerCase());
  if (existing >= 0) {
    shoes[existing].lastUsed = new Date().toISOString();
    shoes[existing].name = trimmed; // keep latest casing
  } else {
    shoes.push({ name: trimmed, lastUsed: new Date().toISOString() });
  }
  localStorage.setItem(LS_SHOES, JSON.stringify(shoes));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ─── Anonymous Profile ───────────────────────────────────────────────────────
export function getAnonId(): string {
  let id = localStorage.getItem(LS_ANON_ID);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem(LS_ANON_ID, id);
  }
  return id;
}

/** Everything answered except "didn't run". */
function loadRuns(): Partial<FeedbackEntry>[] {
  try {
    const entries = JSON.parse(localStorage.getItem(LS_FEEDBACK) ?? "[]") as Partial<FeedbackEntry>[];
    return entries.filter(e => e.clothingFeel !== "didnt-run");
  } catch { return []; }
}

export function getFeedbackCount(): number {
  return loadRuns().length;
}

export function getPersonalInsight(): string | null {
  try {
    const entries = loadRuns();
    if (entries.length < 3) return null;

    // Most-used shoe (3+ entries with shoes)
    const withShoes = entries.filter(e => e.shoes);
    if (withShoes.length >= 3) {
      const shoeCounts: Record<string, number> = {};
      for (const e of withShoes) {
        const s = e.shoes!.toLowerCase();
        shoeCounts[s] = (shoeCounts[s] || 0) + 1;
      }
      const top = Object.entries(shoeCounts).sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] >= 2) return `Most-used shoe: ${withShoes.find(e => e.shoes!.toLowerCase() === top[0])!.shoes} (${top[1]} runs).`;
    }

    // Effort distribution (10+ entries)
    if (entries.length >= 10) {
      const effortCounts: Record<string, number> = {};
      for (const e of entries) {
        if (e.effortLevel) effortCounts[e.effortLevel] = (effortCounts[e.effortLevel] || 0) + 1;
      }
      const topEffort = Object.entries(effortCounts).sort((a, b) => b[1] - a[1])[0];
      if (topEffort) {
        const pct = Math.round((topEffort[1] / entries.length) * 100);
        if (pct >= 40) return `${pct}% of your runs are ${topEffort[0]} effort.`;
      }
    }

    // Seasonal context — runs this month
    const now = new Date();
    const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const thisMonthCount = entries.filter(e => e.date?.startsWith(monthStr)).length;
    if (thisMonthCount >= 2) return `You've logged ${thisMonthCount} runs in ${monthNames[now.getMonth()]}.`;

    return null;
  } catch { return null; }
}

// ─── Day checks ──────────────────────────────────────────────────────────────
export function hasFeedbackToday(): boolean {
  const today = localDateStr(new Date());
  return loadRuns().some(e => e.date === today);
}

export function isFeedbackDismissedToday(): boolean {
  return localStorage.getItem(LS_FEEDBACK_DISMISSED) === localDateStr(new Date());
}

export function dismissFeedbackToday(): void {
  localStorage.setItem(LS_FEEDBACK_DISMISSED, localDateStr(new Date()));
}

// ─── Save ────────────────────────────────────────────────────────────────────
/** An entry for the hour on screen, dated by that hour, with nothing answered yet. */
export function buildEntry(b: FeedbackBriefing, ctx: FeedbackContext): FeedbackEntry {
  const h = b.hour;
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    anonId: getAnonId(),
    timestamp: new Date().toISOString(),
    date: h.time.slice(0, 10),
    location: ctx.locationName,
    lat: ctx.lat != null ? Math.round(ctx.lat * 100) / 100 : null,
    lng: ctx.lng != null ? Math.round(ctx.lng * 100) / 100 : null,
    synced: false,
    weather: {
      hour: new Date(h.time).getHours(),
      tempF: Math.round(h.temperature),
      feelsLikeF: Math.round(h.apparentTemperature),
      dewPointF: Math.round(h.dewPoint),
      humidity: Math.round(h.humidity),
      windMph: Math.round(h.windSpeed),
      gustsMph: Math.round(h.windGusts),
      precipProb: h.precipProbability,
      precipIn: h.precipitation,
      cloudCover: h.cloudCover,
      uvIndex: h.uvIndex,
      weatherCode: h.weatherCode,
      visibility: h.visibility,
      sunrise: ctx.sunrise,
      sunset: ctx.sunset,
    },
    aqiForHour: b.aqiForHour ?? null,
    recommended: {
      runType: b.runType.type,
      clothingTop: b.clothing.top,
      clothingBottom: b.clothing.bottom,
      accessories: b.clothing.accessories,
      paceAdjustMin: b.paceAdjustment.min,
      paceAdjustMax: b.paceAdjustment.max,
      paceAdjustType: b.paceAdjustment.type,
      bestWindowStart: ctx.bestWindowStart,
      bestWindowEnd: ctx.bestWindowEnd,
      iceRisk: b.iceRisk.risk,
    },
    prefs: {
      effort: ctx.selectedEffort,
      runsHot: ctx.runsHot,
      basePace: ctx.basePace,
    },
    clothingFeel: null,
    effortLevel: null,
    shoes: null,
    wornTop: null,
    wornBottom: null,
  };
}

export function saveFeedback(b: FeedbackBriefing, ctx: FeedbackContext, state: FeedbackState): void {
  storeEntry({
    ...buildEntry(b, ctx),
    date: localDateStr(new Date()),
    clothingFeel: state.feedbackClothing,
    effortLevel: state.feedbackEffortLevel,
    shoes: state.feedbackShoes || null,
    wornTop: state.feedbackWornTop || null,
    wornBottom: state.feedbackWornBottom || null,
  });

  // Persist shoe to history if provided
  if (state.feedbackShoes) {
    saveShoeToHistory(state.feedbackShoes);
  }
}

export function storeEntry(entry: FeedbackEntry): void {
  let entries: unknown[] = [];
  try {
    const raw = localStorage.getItem(LS_FEEDBACK);
    if (raw) entries = JSON.parse(raw);
  } catch { /* ignore */ }

  entries.push(entry);
  localStorage.setItem(LS_FEEDBACK, JSON.stringify(entries));

  // Notify header button
  window.dispatchEvent(new CustomEvent("runcast:feedback-submitted"));
}

// ─── Clothing tier options for the "what did you wear?" picker ──────────────
export const TOP_OPTIONS = [
  "Singlet or sports bra",
  "T-shirt or singlet",
  "T-shirt or light long sleeve",
  "Long-sleeve tech tee",
  "Long-sleeve base layer + half-zip or vest",
  "Base layer + midweight jacket",
  "Thermal base layer + insulated jacket",
  "Base + mid + wind shell",
];

export const BOTTOM_OPTIONS = [
  "Split shorts",
  "Shorts",
  "Shorts or half tights",
  "Running tights",
  "Insulated tights",
  "Insulated tights + wind pants",
];
