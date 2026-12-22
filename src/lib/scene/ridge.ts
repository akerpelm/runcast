/** Still version of the terrain, for pages and share images that should ship no scripts. */
type Point = readonly [x: number, y: number];
export type Ridge = { line: string; area: string };

export const RIDGE_WIDTH = 1440;
export const RIDGE_HEIGHT = 220;

/** Far to near, heights from 0 to 1 at even steps across the width. */
const SKYLINES: readonly (readonly number[])[] = [
  [0.5, 0.62, 0.55, 0.7, 0.58, 0.66, 0.8, 0.68, 0.6, 0.72, 0.56, 0.6],
  [0.34, 0.3, 0.5, 0.42, 0.3, 0.44, 0.36, 0.56, 0.46, 0.34, 0.48, 0.4],
  [0.2, 0.12, 0.16, 0.34, 0.24, 0.12, 0.1, 0.22, 0.5, 0.94, 0.62, 0.34],
];
/** Where the near ridge peaks, as a share of the picture. The flag stands here. */
export const SUMMIT = { x: 9 / 11, y: 1 - 0.94 * 0.9 } as const;

const round = (n: number) => Math.round(n * 10) / 10;

/** Flat at every point, so each one reads as a summit, a saddle or a valley floor. */
function curve(points: readonly Point[]): string {
  return points.map(([x, y], i) => {
    const before = points[i - 1];
    if (!before) return `M${round(x)} ${round(y)}`;
    const mid = round((before[0] + x) / 2);
    return `C${mid} ${round(before[1])} ${mid} ${round(y)} ${round(x)} ${round(y)}`;
  }).join("");
}

export function ridges(width = RIDGE_WIDTH, height = RIDGE_HEIGHT): Ridge[] {
  return SKYLINES.map((heights) => {
    const line = curve(heights.map((h, i): Point => [(i / (heights.length - 1)) * width, height - h * 0.9 * height]));
    return { line, area: `${line}V${height}H0Z` };
  });
}

/** Share of the slope under snow: none at 40°F and above, all of it at 0°F. */
export const snowCover = (tempF: number): number => Math.min(1, Math.max(0, (40 - tempF) / 40));
