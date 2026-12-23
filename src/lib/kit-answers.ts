/**
 * Asks how the kit was after a run, and lets the answers move later picks.
 * Each day keeps the last hour the runner looked at, on this device only, until they answer.
 */
import { LS_FEEDBACK, type FeedbackEntry } from "./feedback";
import { hourWhen } from "./today/model";
import { localDateStr } from "./display";

export type KitAnswer = "too-cold" | "just-right" | "too-warm" | "didnt-run";
export type Look = FeedbackEntry;

const LS_LOOKS = "runcast-kit-looks";
const STEP_F = 5; // the same nudge as "I run hot"
const MAX_SHIFT_F = 15;
const REPEAT_WITHIN = 5;

export const lookTime = (look: Look) => `${look.date}T${String(look.weather.hour).padStart(2, "0")}:00`;

function dayBefore(now: Date): string {
  return localDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

/** Keeps one look a day. A look whose hour has passed stays, because it may be the run to ask about. */
export function withLook(looks: Look[], look: Look, now: Date): Look[] {
  const recent = looks.filter((l) => l.date >= dayBefore(now));
  const tomorrow = localDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const waiting = recent.some((l) => l.date === look.date && hourWhen(lookTime(l), now) === "over");
  // Days further out are browsing, and their forecast will have changed by then.
  if (waiting || look.date > tomorrow || hourWhen(lookTime(look), now) === "over") return recent;
  return [...recent.filter((l) => l.date !== look.date), look];
}

/** The latest look from today or yesterday whose hour is over and whose day has no logged run. */
export function dueLook(looks: Look[], entries: FeedbackEntry[], now: Date): Look | null {
  const ranOn = new Set(entries.filter((e) => e.clothingFeel !== "didnt-run").map((e) => e.date));
  const due = looks.filter((l) => l.date >= dayBefore(now) && hourWhen(lookTime(l), now) === "over" && !ranOn.has(l.date));
  return due.sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

/**
 * Degrees F to add to the temperature a runner dresses for. Two complaints the same way within
 * five answers move it one step; it then waits for new complaints, so it settles once the kit is right.
 */
export function kitShiftFrom(entries: FeedbackEntry[]): number {
  // Wearing something else says nothing about our pick.
  const answers = entries
    .filter((e) => (!e.wornTop || e.wornTop === e.recommended?.clothingTop) && (!e.wornBottom || e.wornBottom === e.recommended?.clothingBottom))
    .map((e) => e.clothingFeel)
    .filter((feel) => feel === "too-cold" || feel === "just-right" || feel === "too-warm");
  let shift = 0;
  let last: { feel: string; at: number } | null = null;
  answers.forEach((feel, at) => {
    if (feel === "just-right") return;
    const repeated = last?.feel === feel && at - last.at < REPEAT_WITHIN;
    if (repeated) shift = Math.max(-MAX_SHIFT_F, Math.min(MAX_SHIFT_F, shift + (feel === "too-cold" ? -STEP_F : STEP_F)));
    last = repeated ? null : { feel, at };
  });
  return shift;
}

// ─── This device ─────────────────────────────────────────────────────────────
function readList(key: string): FeedbackEntry[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberLook(look: Look, now: Date): void {
  try {
    localStorage.setItem(LS_LOOKS, JSON.stringify(withLook(readList(LS_LOOKS), look, now)));
  } catch { /* storage is full or blocked: nothing to ask about later */ }
}

export function loadDueLook(now: Date): Look | null {
  return dueLook(readList(LS_LOOKS), readList(LS_FEEDBACK), now);
}

export function forgetLooksThrough(date: string): void {
  localStorage.setItem(LS_LOOKS, JSON.stringify(readList(LS_LOOKS).filter((l) => l.date > date)));
}

export function loadKitShift(): number {
  return kitShiftFrom(readList(LS_FEEDBACK));
}
