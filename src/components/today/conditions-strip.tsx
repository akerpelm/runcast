import { getConditionLabel } from "@/lib/icons";
import { speedDisplay, tempDisplay } from "@/lib/display";
import { useToday } from "./today-context";

/** The chosen hour's weather, one line under the road. */
export function ConditionsStrip() {
  const { view } = useToday();
  const { b, prefs } = view;
  const h = b.hour;
  const calm = h.windSpeed < 5;
  const facts: [string, string, string][] = [
    ["Temperature", tempDisplay(h.temperature, prefs.celsius), `feels ${tempDisplay(h.apparentTemperature, prefs.celsius)}`],
    ["Wind", calm ? "Calm" : speedDisplay(h.windSpeed, prefs.metric), calm ? "" : `gusts ${speedDisplay(h.windGusts, prefs.metric)}`],
    ["Rain", `${h.precipProbability}%`, "chance"],
    ["Sky", getConditionLabel(h.weatherCode), ""],
    ["Dew point", tempDisplay(h.dewPoint, prefs.celsius), ""],
    ["Air quality", b.aqiForHour === undefined ? "No data" : `${Math.round(b.aqiForHour)}`, ""],
    ["Daylight", b.daylight.sunrise, `to ${b.daylight.sunset}`],
  ];
  return (
    <section className="road-now" aria-label="Conditions at the chosen hour">
      <dl>
        {facts.map(([name, value, note]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd><b>{value}</b> {note && <span>{note}</span>}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
