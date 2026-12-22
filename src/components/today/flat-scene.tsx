import { RIDGE, VIEW_UNITS } from "@/lib/scene/terrain";
import { THUMB } from "./scrubber";

/** Later days are scenery, as in the full scene. */
const BACKDROP = 0.42;

/** Flat silhouette of the day for browsers without WebGL2. Rows run from far to near; the last is the chosen day. */
export function FlatScene({ heights, layers }: { heights: number[][]; layers: string[] }) {
  const path = (row: number[], back: number) => {
    const step = 100 / Math.max(1, row.length - 1);
    const y = (h: number) => (100 - back * 9 - ((h * (back ? BACKDROP : 1) * RIDGE) / VIEW_UNITS) * 100).toFixed(2);
    // Runs on past both edges, so the ground still fills a wide window.
    return `M-200 100V${y(0.05)}${row.map((h, i) => `L${(i * step).toFixed(2)} ${y(h)}`).join("")}L300 ${y(0.05)}V100Z`;
  };
  return (
    <div className="absolute inset-x-0 bottom-0 mx-auto h-[calc(100%-1.5rem)] max-w-6xl px-2 sm:px-4">
      <div className="h-full" style={{ paddingInline: THUMB }}>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
          {heights.map((row, i) => <path key={i} d={path(row, heights.length - 1 - i)} fill={layers[i] ?? layers[0]} />)}
        </svg>
      </div>
    </div>
  );
}
