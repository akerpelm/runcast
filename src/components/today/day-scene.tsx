import { useMemo, type RefObject } from "react";
import { weekEffort, type WeekEffort } from "@/lib/scene/effort";
import type { Frame } from "@/lib/scene/gl";
import { lightFor, type Light } from "@/lib/scene/light";
import { createTerrain, type TerrainTarget } from "@/lib/scene/terrain";
import { FlatScene } from "./flat-scene";
import { SceneCanvas } from "./scene-canvas";
import { THUMB } from "./scrubber";
import { useToday } from "./today-context";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function useHourLight(): Light {
  const { b } = useToday().view;
  return lightFor({ time: b.hour.time, sunrise: b.daily.sunrise, sunset: b.daily.sunset, cloudCover: b.hour.cloudCover });
}

/** The week's heights; recomputed when the forecast or the clock hour changes, not on every drag. */
export function useWeek(): WeekEffort {
  const { scoring, days } = useToday().view;
  const { weather, airQuality, workday } = scoring;
  const clock = new Date().setMinutes(0, 0, 0);
  return useMemo(() => weekEffort(scoring, days, new Date()), [weather, airQuality, workday, clock]);
}

type Props = { trackRef: RefObject<HTMLDivElement | null>; className: string };

/** The day drawn as terrain: the better the hour to run, the higher the ground. */
export function DayScene({ trackRef, className }: Props) {
  const { view } = useToday();
  const light = useHourLight();
  const { days } = view;

  const week = useWeek();
  const dayIndex = Math.max(0, days.findIndex((d) => d.date === view.day));

  const frameOf = (canvas: DOMRect, track: DOMRect): Frame => ({
    x0: track.left - canvas.left + THUMB,
    x1: track.right - canvas.left - THUMB,
    ground: track.bottom - canvas.top,
    height: track.height,
  });

  const temp = view.b.hour.temperature;
  const target = (canvas: DOMRect, track: DOMRect): TerrainTarget => ({
    week,
    day: dayIndex,
    light,
    snow: clamp01((36 - temp) / 30),
    dry: clamp01((temp - 68) / 24),
    frame: frameOf(canvas, track),
  });
  const rows = [2, 1, 0].map((k) => {
    const from = week.dayStart[Math.min(week.dayStart.length - 1, dayIndex + k)] ?? 0;
    return week.values.slice(from, from + 24);
  });
  const night = light.isDay ? "" : "-night";
  return (
    <div className={className}>
      <SceneCanvas create={createTerrain} target={target} trackRef={trackRef} fallback={<FlatScene heights={rows} layers={["far", "mid", "near"].map((r) => `var(--ridge-${r}${night})`)} />} />
    </div>
  );
}
