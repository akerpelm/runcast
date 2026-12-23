import { createContext, useContext } from "react";
import type { EffortLevel, HourBriefing, UserPaces } from "@/lib/state";
import type { ComputeBestWindowParams } from "@/lib/compute";
import type { BestWindowResult, Cost } from "@/lib/formulas/best-window";
import type { DailyWeather, HourlyWeather, WeatherData } from "@/lib/weather";
import type { GeoLocation } from "@/lib/geo";
import type { SheetId } from "@/lib/today/url";
import type { FeedbackContext } from "@/lib/feedback";

export type Prefs = {
  paces: UserPaces;
  effort: EffortLevel;
  runsHot: boolean;
  /** Offer times either side of weekday work. */
  workday: boolean;
  celsius: boolean;
  metric: boolean;
};

export type ThemeChoice = "system" | "light" | "dark";

/** Everything the Today screen renders, derived once per render from state + forecast. */
export type TodayView = {
  embed: boolean;
  location: GeoLocation;
  approximate: boolean;
  /** Background refresh in flight while older data is on screen. */
  updating: boolean;
  weather: WeatherData;
  /** The time in the forecast's city. */
  now: Date;
  days: DailyWeather[];
  day: string;
  dayLabel: string;
  hours: HourlyWeather[];
  hourIndex: number;
  isBestHour: boolean;
  b: HourBriefing;
  bw: BestWindowResult;
  /** What counts against each hour of the day, by hour time. */
  costs: Map<string, Cost[]>;
  /** What the scores were computed from; the scene scores every other day the same way. */
  scoring: ComputeBestWindowParams;
  /** Run band per hour time (0 best .. 4 worst); missing = already passed. */
  bands: Map<string, number>;
  prefs: Prefs;
  sheet: SheetId | null;
  logged: boolean;
  /** Degrees F the runner's own answers add to the temperature they dress for. */
  kitShift: number;
  feedbackContext: FeedbackContext;
};

export type TodayActions = {
  selectDay: (day: string) => void;
  selectHour: (index: number) => void;
  selectEffort: (effort: EffortLevel) => void;
  openSheet: (id: SheetId) => void;
  closeSheet: () => void;
  savePaces: (paces: UserPaces) => void;
  setRunsHot: (value: boolean) => void;
  setWorkday: (value: boolean) => void;
  setUnits: (units: { celsius?: boolean; metric?: boolean }) => void;
  setTheme: (choice: ThemeChoice) => void;
  theme: ThemeChoice;
  changeLocation: (loc: GeoLocation) => void;
  usePreciseLocation: () => Promise<void>;
  /** A run was logged or a kit question answered. */
  answersChanged: () => void;
  notify: (kind: "success" | "error" | "info", title: string, description?: string) => void;
};

export const TodayContext = createContext<{ view: TodayView; actions: TodayActions } | null>(null);

export function useToday(): { view: TodayView; actions: TodayActions } {
  const ctx = useContext(TodayContext);
  if (!ctx) throw new Error("useToday must be used inside <TodayContext.Provider>");
  return ctx;
}
