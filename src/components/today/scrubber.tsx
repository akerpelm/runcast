import { useRef, type PointerEvent } from "react";

type Props = { count: number; value: number; valueText: string; onChange: (index: number) => void };

/** Half the thumb. Hour centres are inset by this much, so the drawing, the labels and the input agree. */
export const THUMB = 22;

/** The invisible range input over the scene. */
export function Scrubber({ count, value, valueText, onChange }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);

  // iOS only moves a range input when the finger starts on its thumb. Here the whole scene should drag.
  function hourUnder(e: { clientX: number; currentTarget: HTMLInputElement }): number {
    const box = e.currentTarget.getBoundingClientRect();
    const along = (e.clientX - box.left - THUMB) / (box.width - THUMB * 2);
    return Math.round(Math.min(1, Math.max(0, along)) * (count - 1));
  }
  function onPointerMove(e: PointerEvent<HTMLInputElement>) {
    if (e.pointerType !== "touch" || !start.current) return;
    const across = Math.abs(e.clientX - start.current.x);
    if (across > 6 && across > Math.abs(e.clientY - start.current.y)) onChange(hourUnder(e));
  }

  return (
    <input
      type="range"
      className="scrub z-20"
      min={0}
      max={count - 1}
      step={1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerMove={onPointerMove}
      onPointerUp={() => { start.current = null; }}
      onPointerCancel={() => { start.current = null; }}
      onClick={(e) => e.detail > 0 && onChange(hourUnder(e))}
      aria-label="Hour to run"
      aria-valuetext={valueText}
    />
  );
}
