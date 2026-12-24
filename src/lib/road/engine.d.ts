import type { RoadView } from "./view";

export type RoadParts = { stage: HTMLElement; bar: HTMLElement; kit: HTMLElement; clock: HTMLElement };
export type Road = { set(view: RoadView): void; destroy(): void };
export function createRoad(options: {
  canvas: HTMLCanvasElement;
  parts: RoadParts;
  first: RoadView;
  /** CSS font-family list for the painted lettering. */
  font: string;
  onLive: () => void;
  onFail: (error: unknown) => void;
  /** This device can't keep the road moving. */
  onSlow: () => void;
}): Road;
