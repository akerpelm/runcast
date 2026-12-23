import { useRef, useState, type PointerEvent, type Ref } from "react";
import { getConditionLabel } from "@/lib/icons";
import { tempDisplay } from "@/lib/display";
import { bandWord, hourLabel, shortHour } from "@/lib/today/model";
import { useToday } from "./today-context";

/** The day as a crossing you can drag along. The stripes are painted on the road; this holds the handle and the real range input. */
export function HourBar({ ref }: { ref: Ref<HTMLDivElement> }) {
  const { view, actions } = useToday();
  const { hours, hourIndex, bands, bw, prefs, b } = view;
  const input = useRef<HTMLInputElement>(null);
  const [held, setHeld] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const count = hours.length;
  const label = hourLabel(b.hour.time);
  const option = bw.ranked.find((w) => w.startHour === b.hour.time);
  const praise = b.hour.time === bw.startHour ? ", best time" : option ? `, ${option.label}` : "";
  const hovered = hover !== null && hover !== hourIndex ? hours[hover] : undefined;

  function hourAt(e: PointerEvent<HTMLDivElement>): number {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * count)));
  }
  function pick(i: number) {
    if (i !== hourIndex) actions.selectHour(i);
  }

  return (
    <div
      ref={ref}
      className="road-bar"
      data-held={held || undefined}
      onMouseDown={(e) => e.preventDefault()} // or the browser takes focus off the hour right after it is set
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setHeld(true);
        input.current?.focus({ preventScroll: true });
        pick(hourAt(e));
      }}
      onPointerMove={(e) => {
        const i = hourAt(e);
        if (held) pick(i);
        if (e.pointerType === "mouse") setHover(i);
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHover(null)}
    >
      <input
        ref={input}
        type="range"
        min={0}
        max={count - 1}
        value={hourIndex}
        onChange={(e) => actions.selectHour(Number(e.target.value))}
        aria-label="Hour to run"
        aria-valuetext={`${label}, ${bandWord(bands.get(b.hour.time))}, ${tempDisplay(b.hour.temperature, prefs.celsius)}, ${getConditionLabel(b.hour.weatherCode)}${praise}`}
      />
      {hovered && (
        <div className="road-ghost" style={{ width: `${100 / count}%`, transform: `translateX(${(hover ?? 0) * 100}%)` }} aria-hidden="true">
          {shortHour(hovered.time)}
        </div>
      )}
      <div className="road-knob" style={{ transform: `translateX(calc(clamp(3.4rem, ${((hourIndex + 0.5) / count) * 100}cqw, 100cqw - 3.4rem) - 50%))` }} aria-hidden="true">
        <svg width="9" height="14" viewBox="0 0 9 14"><path d="M9 0V14L0 7Z" /></svg>
        <span>{label}</span>
        <svg width="9" height="14" viewBox="0 0 9 14"><path d="M0 0V14L9 7Z" /></svg>
      </div>
    </div>
  );
}
