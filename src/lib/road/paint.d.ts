import type { RoadParts } from "./engine";
import type { RoadView } from "./view";

export function painter(
  parts: RoadParts,
  font: string,
  get: () => { v: RoadView; small: boolean; W: number; H: number; dpr: number; snow: boolean },
): { layout: () => unknown; drawPaint: (canvas: HTMLCanvasElement) => void; lettered: () => { x: number; y: number; w: number; h: number }[] };
