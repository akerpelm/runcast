import { useEffect, useRef } from "react";
import { getDayLabel } from "@/lib/display";
import { centerInRow } from "./center-in-row";
import { SvgIcon } from "./svg-icon";
import { useToday } from "./today-context";
import { Wordmark } from "./wordmark";

const GEAR = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`;
const CHEVRON = `<svg viewBox="0 0 12 8" width="12" height="8" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m1.5 1.5 4.500 4.500 4.500-4.500"/></svg>`;

const weekday = (date: string) => new Date(`${date}T12:00`).toLocaleDateString("en-US", { weekday: "short" });

export function RoadHeader() {
  const { view, actions } = useToday();
  const active = useRef<HTMLButtonElement>(null);

  // Keep the chosen day in view when the row scrolls (DOM sync only).
  useEffect(() => {
    centerInRow(active.current);
  }, [view.day]);

  return (
    <header className="road-header">
      {view.embed ? (
        <a href="https://shouldirun.today/" target="_blank" rel="noopener" className="road-mark">
          <Wordmark />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <a href="/" className="road-mark"><Wordmark /></a>
      )}
      <nav aria-label="Choose a day" data-scroll-row className="road-days">
        {view.days.map((d) => {
          const on = d.date === view.day;
          const full = getDayLabel(d.date, view.now);
          return (
            <button key={d.date} ref={on ? active : undefined} type="button" aria-pressed={on} onClick={() => actions.selectDay(d.date)}>
              {/\d/.test(full) ? <><span aria-hidden="true">{weekday(d.date)}</span><span className="sr-only">{full}</span></> : full}
            </button>
          );
        })}
      </nav>
      {view.embed ? (
        <p className="road-place">{view.location.name}</p>
      ) : (
        <div className="flex min-w-0 items-center">
          <button type="button" onClick={() => actions.openSheet("location")} className="road-place">
            <span className="truncate">{view.location.name}</span>
            {view.approximate && <span className="shrink-0 text-sm font-semibold opacity-80">approx.</span>}
            <SvgIcon svg={CHEVRON} className="inline-flex shrink-0" />
            <span className="sr-only">, change location</span>
          </button>
          <button type="button" onClick={() => actions.openSheet("settings")} aria-label="Settings: units and appearance" className="grid h-11 w-11 shrink-0 place-items-center">
            <SvgIcon svg={GEAR} />
          </button>
        </div>
      )}
    </header>
  );
}
