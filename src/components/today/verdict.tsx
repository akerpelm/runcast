import { hourWhen, runTypeCopy } from "@/lib/today/model";
import { whyHour, worseThan } from "@/lib/today/why";
import { hourLabel } from "@/lib/today/model";
import type { HourlyWeather } from "@/lib/weather";
import { useToday } from "./today-context";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What to do at this hour and why, beside the best time and its alternatives in day order. */
export function Verdict() {
  const { view, actions } = useToday();
  const { b, bw, costs, hours, hourIndex, days, day } = view;
  const over = hourWhen(b.hour.time, new Date()) === "over";
  const best = bw.ranked[0];
  const bestHour = hours.find((h) => h.time === bw.startHour);
  const subject = (hour: HourlyWeather) => ({ hour, costs: costs.get(hour.time) ?? [] });
  const why = whyHour(subject(b.hour), bestHour ? subject(bestHour) : null, !over, day === days[0]?.date ? "left today" : "of the day");

  return (
    <section className="road-verdict" aria-label="The call">
      <div className="min-h-[5.6rem]">
        <p className="text-[1.7rem] leading-tight font-black">{over ? "Pick a time still ahead" : runTypeCopy(b.runType.type, b.runType.reason)}</p>
        <p className="mt-1 max-w-[60ch]">{why}</p>
      </div>
      {!best ? (
        <p>No good times left today. Try tomorrow.</p>
      ) : (
        <ul aria-label="Good times to run" className="road-options">
          {[...bw.ranked].sort((x, y) => x.startHour.localeCompare(y.startHour)).map((w) => {
            const index = hours.findIndex((h) => h.time === w.startHour);
            const worse = worseThan(costs.get(w.startHour) ?? [], costs.get(best.startHour) ?? []).slice(0, 2);
            return (
              <li key={w.startHour}>
                <button type="button" aria-pressed={index === hourIndex} onClick={() => actions.selectHour(index)}>
                  <span><strong>{hourLabel(w.startHour)}</strong> {w.label}</span>
                  <span>{w === best ? (w.duringWork ? "Best, during work" : "Best") : worse.length ? capital(worse.join(", ")) : "Just as good"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
