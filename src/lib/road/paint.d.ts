import type { RoadParts } from "./engine";
import type { RoadView } from "./view";

/** The hour's road, photographed under one coat of paint and, in snow, ploughed. dim: darken the tar behind small lettering. */
type Photos = { paint: HTMLImageElement; tar: HTMLImageElement | null; dim: boolean };

export function painter(
  parts: RoadParts,
  font: string,
  get: () => { v: RoadView; small: boolean; W: number; H: number; dpr: number; snow: boolean },
): { layout: () => unknown; drawPaint: (canvas: HTMLCanvasElement, photos?: Photos) => void; lettered: () => { x: number; y: number; w: number; h: number }[] };
