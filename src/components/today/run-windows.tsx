import { EFFORT_LABELS } from "@/lib/state";
import { distDisplay } from "@/lib/display";
import { timeRange } from "@/lib/today/model";
import { useToday } from "./today-context";

export function RunWindows() {
  const { view } = useToday();
  const { b, bw, prefs } = view;
  if (!bw.ranked.length) return <p className="text-sm text-muted-foreground">No run windows left for this day.</p>;

  const pace = prefs.paces[prefs.effort] || prefs.paces.easy;
  const minsToSunset = (new Date(b.daily.sunset).getTime() - new Date(b.hour.time).getTime()) / 60000;
  const showSunset = pace > 0 && minsToSunset > 0 && minsToSunset < 480;

  return (
    <>
      <ul>
        {bw.ranked.map((w, i) => (
          <li key={w.startHour} className="border-t border-hair py-3">
            <div>
              <p className="text-base font-bold">{w.label}, {timeRange(w.startHour, w.endHour)}{i === 0 ? (w.duringWork ? ". Best, during work" : ". Best") : ""}</p>
              <p className="text-sm text-muted-foreground">{w.summary}</p>
            </div>
          </li>
        ))}
      </ul>
      {showSunset && (
        <p className="mt-2 text-sm text-muted-foreground">
          About {distDisplay(minsToSunset / (pace / 60), prefs.metric)} at {EFFORT_LABELS[prefs.effort].toLowerCase()} pace before sunset.
        </p>
      )}
    </>
  );
}
