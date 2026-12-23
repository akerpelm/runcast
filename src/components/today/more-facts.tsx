import { getDayLabel } from "@/lib/display";
import { formatTime } from "@/lib/formulas/daylight";
import { daylightNote, hourLabel } from "@/lib/today/model";
import { useToday } from "./today-context";

/** What the strip under the road leaves out. */
export function MoreFacts() {
  const { view, actions } = useToday();
  const { b, prefs, embed } = view;
  const h = b.hour;
  const light = daylightNote(h.time, b.daily.sunrise, b.daily.sunset, b.daylight.sunset, b.daylight.sunrise);
  const facts: [string, string][] = [
    ["UV index", `${Math.round(h.uvIndex)}`],
    ["Humidity", `${Math.round(h.humidity)}%`],
    ["Visibility", prefs.metric ? `${(h.visibility / 1000).toFixed(0)} km` : `${(h.visibility / 1609).toFixed(0)} mi`],
    ...(b.nextRain ? [["Next rain", `${getDayLabel(b.nextRain.time.slice(0, 10), view.now)} ${formatTime(new Date(b.nextRain.time))}`] as [string, string]] : []),
    ...(light ? [["Light", light] as [string, string]] : []),
  ];
  return (
    <section aria-labelledby="more-title" className="mt-8">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="more-title" className="section-title">More about {hourLabel(h.time)}</h2>
        {!embed && <button type="button" onClick={() => actions.openSheet("hours")} className="text-link">Hour by hour</button>}
      </div>
      <dl className="mt-1 grid grid-cols-2 gap-x-8">
        {facts.map(([name, value]) => (
          <div key={name} className="flex items-baseline justify-between gap-3 border-t-2 border-dashed border-hair py-2.5">
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd className="text-right text-[0.95rem] font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[0.95rem] text-muted-foreground"><span className="font-bold text-foreground">Why this call:</span> {b.runType.reason}</p>
    </section>
  );
}
