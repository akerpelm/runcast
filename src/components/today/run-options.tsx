import { hourLabel } from "@/lib/today/model";
import { worseThan } from "@/lib/today/why";
import { useToday } from "./today-context";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The best time and the best alternatives for a different schedule, in day order. */
export function RunOptions() {
  const { view, actions } = useToday();
  const { bw, costs, hours, hourIndex } = view;
  const best = bw.ranked[0];
  if (!best) return <p className="text-muted-foreground">No good times left today. Try tomorrow.</p>;
  const inOrder = [...bw.ranked].sort((a, b) => a.startHour.localeCompare(b.startHour));

  // Four across a phone need tighter cards.
  const crowded = inOrder.length > 3;

  return (
    <ul aria-label="Good times to run" className={`grid auto-cols-fr grid-flow-col gap-1.5 sm:gap-3 ${inOrder.length === 1 ? "grid-cols-2" : ""}`}>
      {inOrder.map((w) => {
        const index = hours.findIndex((h) => h.time === w.startHour);
        const on = index === hourIndex;
        const isBest = w === best;
        const worse = worseThan(costs.get(w.startHour) ?? [], costs.get(best.startHour) ?? []).slice(0, 2);
        return (
          <li key={w.startHour} className="flex">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => actions.selectHour(index)}
              className={`press flex w-full flex-col items-start rounded-xl border py-2 text-left sm:px-4 lg:grid lg:grid-cols-[auto_1fr] lg:items-center lg:gap-x-4 lg:py-2.5 ${crowded ? "px-2" : "px-3"} ${on ? "border-foreground bg-foreground text-background" : "border-input hover:bg-muted"}`}
            >
              <span className={`lg:col-start-2 lg:self-end ${crowded ? "text-[0.8125rem] sm:text-sm" : "text-sm"}`}>{w.label}</span>
              <span className="font-(family-name:--face-display) text-lg leading-tight font-semibold tracking-[-0.02em] whitespace-nowrap sm:text-2xl lg:row-span-2 lg:row-start-1">{hourLabel(w.startHour)}</span>
              <span className="text-sm leading-snug font-semibold max-lg:mt-0.5 lg:col-start-2 lg:self-start">{isBest ? "Best" : worse.length ? capital(worse.join(", ")) : "Just as good"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
