import { useRef } from "react";
import { hazardMark } from "@/lib/icons";
import { hourLabel } from "@/lib/today/model";
import { HourBar } from "./hour-bar";
import { Road } from "./road";
import { RoadHeader } from "./road-header";
import { SvgIcon } from "./svg-icon";
import { useToday } from "./today-context";

/** The road at the chosen hour. The hour, the kit and the day's crossing are painted on it, so their text is repeated here for screen readers. */
export function Hero() {
  const { view, actions } = useToday();
  const stage = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const kit = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLHeadingElement>(null);
  const { b, prefs, embed } = view;
  const alerts = b.safetyAlerts;
  const more = alerts.length - 2;
  // Weekends have no workday to plan around.
  const weekend = [0, 6].includes(new Date(`${view.day}T12:00`).getDay());

  return (
    <section ref={stage} className="road-stage" aria-label="The road at the chosen hour">
      <Road stage={stage} bar={bar} kit={kit} clock={clock} />
      <RoadHeader />
      <h2 ref={clock} className="road-clock"><span className="sr-only">{hourLabel(b.hour.time)}</span></h2>
      <div ref={kit} className="road-kit" aria-hidden="true" />
      {alerts.length > 0 && (
        <button type="button" className="road-warn" onClick={() => actions.openSheet("hours")} disabled={embed}>
          {alerts.slice(0, 2).map((a, i) => (
            <span key={a.title}>
              <SvgIcon svg={hazardMark(a.severity)} className="inline-flex shrink-0 [&_svg]:h-4.5 [&_svg]:w-4.5" />
              {a.title}
              {i === 1 && more > 0 && ` +${more} more`}
            </span>
          ))}
        </button>
      )}
      <div className="road-controls">
        <p>Drag or tap to pick a time</p>
        {!embed && (
          <div>
            {!weekend && <button type="button" className="road-toggle" aria-pressed={prefs.workday} onClick={() => actions.setWorkday(!prefs.workday)}>Plan around a 9 to 5</button>}
            <button type="button" className="road-toggle" aria-pressed={prefs.runsHot} onClick={() => actions.setRunsHot(!prefs.runsHot)}>I run hot</button>
          </div>
        )}
      </div>
      <HourBar ref={bar} />
    </section>
  );
}
