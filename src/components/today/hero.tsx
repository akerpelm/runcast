import { useRef, type CSSProperties } from "react";
import { checkIcon, getConditionIcon, getConditionLabel, hazardMark } from "@/lib/icons";
import { speedDisplay, tempDisplay } from "@/lib/display";
import { cssRgb } from "@/lib/scene/light";
import { RIDGE, VIEW_UNITS } from "@/lib/scene/terrain";
import { bandWord, daylightNote, hourLabel, hourWhen, isNightHour, runTypeCopy, shortHour, verdictHeadline } from "@/lib/today/model";
import { whyHour } from "@/lib/today/why";
import { AppHeader } from "./app-header";
import { DayScene, useHourLight, useWeek } from "./day-scene";
import { HeroKit } from "./hero-kit";
import { Scrubber, THUMB } from "./scrubber";
import { SvgIcon } from "./svg-icon";
import { useToday } from "./today-context";

/**
 * The verdict, the reason for it and what to wear, standing on the hour's sky over the day you can drag through.
 * Every line above the scene has a fixed slot, so the ground never moves while dragging.
 */
export function Hero() {
  const { view, actions } = useToday();
  const light = useHourLight();
  const week = useWeek();
  const track = useRef<HTMLDivElement>(null);
  const { b, bw, prefs, isBestHour, bands, hours, hourIndex } = view;
  const h = b.hour;
  const temp = tempDisplay(h.temperature, prefs.celsius);
  const last = Math.max(1, hours.length - 1);
  const at = (i: number) => `calc(${THUMB}px + (100% - ${THUMB * 2}px) * ${i / last})`;

  const options = new Map(bw.ranked.map((w) => [w.startHour, w.label]));
  const isBest = (time: string) => time === bw.startHour;

  const flag = `${isBest(h.time) ? "Best time, " : options.has(h.time) ? `${options.get(h.time)}, ` : ""}${hourLabel(h.time)}`;
  // Flies toward the middle, so it never leaves the screen.
  const flagLeft = hourIndex > last / 2;

  const when = hourWhen(h.time, new Date());
  const headline = verdictHeadline(b.runType.type, h.time, bw, isBestHour, when);
  const dark = daylightNote(h.time, b.daily.sunrise, b.daily.sunset, b.daylight.sunset, b.daylight.sunrise);
  const facts = [
    `${temp}, feels ${tempDisplay(h.apparentTemperature, prefs.celsius)}`,
    getConditionLabel(h.weatherCode).toLowerCase(),
    h.windSpeed >= 5 ? `wind ${speedDisplay(h.windSpeed, prefs.metric)}` : "calm",
  ].join(", ");
  // Sorted worst first. Two fit without pushing the scene down; the hours sheet explains them all.
  const alerts = b.safetyAlerts;
  const named = alerts.slice(0, 2);
  const unnamed = alerts.length - named.length;
  const bestIndex = hours.findIndex((x) => x.time === bw.startHour);

  const day = Math.max(0, view.days.findIndex((d) => d.date === view.day));
  // The floor keeps a flag on the lowest ground from sinking into the hours below.
  const footOf = (i: number) => `max(12px, ${(((week.values[(week.dayStart[day] ?? 0) + i] ?? 0) * RIDGE) / VIEW_UNITS) * 100}%)`;
  const foot = footOf(hourIndex);

  const toBest = bestIndex - hourIndex;
  // The label flies over the hours beside it. If the best one is there, its flag stands clear above.
  const underLabel = Math.abs(toBest) <= 6 && (flagLeft ? toBest < 0 : toBest > 0);
  const bestPole = underLabel ? `max(1.75rem, calc(${foot} - ${footOf(bestIndex)} + 4.5rem))` : "1.75rem";

  // A phone fits a label every third hour, and the chosen and best hours always outrank those.
  const shown = [hourIndex, ...(bestIndex >= 0 && Math.abs(toBest) > 2 ? [bestIndex] : [])];
  const onPhone = (i: number) => shown.includes(i) || (i % 3 === 1 && shown.every((k) => Math.abs(k - i) > 2));

  const subject = (hour: typeof h) => ({ hour, costs: view.costs.get(hour.time) ?? [] });
  const bestHour = hours[bestIndex];
  const why = whyHour(subject(h), bestHour ? subject(bestHour) : null, when !== "over", day === 0 ? "left today" : "of the day");
  const advice = when === "over" ? "Pick a time still ahead" : runTypeCopy(b.runType.type, b.runType.reason);

  const [ink, paper] = light.isDay ? ["var(--ink)", "var(--paper)"] : ["var(--paper)", "var(--ink)"];
  const sky = { "--sky-top": cssRgb(light.skyTop), "--sky-horizon": cssRgb(light.skyHorizon), "--sky-ink": ink, "--marker": ink, "--marker-ink": paper, "--flag": light.isDay ? "var(--overprint)" : "var(--overprint-night)" } as CSSProperties;

  return (
    <section aria-labelledby="verdict-title" className="hero relative overflow-hidden" style={sky}>
      <AppHeader />
      {/* Sits in the sky above the summit, over the scrubber, so only its buttons take the pointer. */}
      <div className="pointer-events-none relative z-30 mx-auto max-w-6xl px-4 pt-2 sm:px-6 lg:-mb-18 lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-x-14 lg:pt-5 max-lg:-mb-4 [&_button]:pointer-events-auto">
        <h2 id="verdict-title" className="verdict lg:col-start-1" data-long={headline.length > 12 || undefined}>{headline}</h2>
        {/* Room for the longest reason, so nothing below moves while dragging. */}
        <p className="mt-2 min-h-[3lh] text-[1.0625rem] max-[389px]:text-base max-[374px]:min-h-[4lh] md:max-lg:min-h-[2lh] leading-snug font-semibold lg:col-start-1 lg:text-xl lg:leading-snug">{`${advice}. ${why}`}</p>
        <HeroKit />
        <div className="lg:col-start-1">
          <p className="mt-1 text-sm leading-snug max-[374px]:line-clamp-2 max-[374px]:min-h-[2lh] min-[375px]:truncate sm:text-base">{facts}</p>
          <div className="flex min-h-12 items-center justify-between gap-4 text-[0.95rem] lg:mt-1 lg:justify-start lg:gap-8">
            <button type="button" onClick={() => actions.openSheet("hours")} className="press -mx-2 flex min-h-12 min-w-0 flex-col justify-center rounded-lg px-2 text-left font-semibold focus-visible:-outline-offset-3">
              {named.length === 0 && <span className="flex items-center gap-2"><SvgIcon svg={checkIcon} />No warnings</span>}
              {named.map((a, i) => (
                <span key={a.title} className="flex max-w-full items-center gap-2 leading-6">
                  <SvgIcon svg={hazardMark(a.severity)} className="inline-flex shrink-0 [&_svg]:h-5 [&_svg]:w-5" />
                  <span className="truncate">{a.title}</span>
                  {i === 1 && unnamed > 0 && <span className="shrink-0 font-normal">+{unnamed} more</span>}
                </span>
              ))}
            </button>
            {dark && <p className="shrink-0">{dark}</p>}
          </div>
        </div>
      </div>

      <div className="relative">
        <DayScene trackRef={track} className="absolute inset-x-0 -top-6 bottom-[4.75rem]" />
        <div className="relative mx-auto max-w-6xl px-2 sm:px-4">
          <div className="relative">
            <div ref={track} className="relative h-[13rem] lg:h-[21rem] [@media(max-height:740px)]:max-lg:h-[11rem]">
              {!isBestHour && bestIndex >= 0 && (
                <span className="pointer-events-none absolute z-20 w-0.5 -translate-x-1/2 bg-[var(--marker)]" style={{ left: at(bestIndex), bottom: footOf(bestIndex), height: bestPole }} aria-hidden="true">
                  <span className="absolute top-0 left-0.5 h-3.5 w-4 bg-[var(--flag)] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
                </span>
              )}
              <div className="marker pointer-events-none absolute inset-y-0 z-10 w-0" style={{ left: at(hourIndex) }} aria-hidden="true">
                <div className="pin absolute" style={{ bottom: foot }}>
                  <span className="absolute bottom-0 -left-px h-[3.25rem] w-0.5 bg-[var(--marker)]" />
                  <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-full bg-[var(--marker)]" />
                  <span className={`absolute bottom-5 px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${flagLeft ? "right-0 rounded-l-lg" : "left-0 rounded-r-lg"} ${isBest(h.time) ? "bg-overprint text-paper" : "bg-[var(--marker)] text-[var(--marker-ink)]"}`}>{flag}</span>
                </div>
              </div>
            </div>

            {/* Shares the scrubber's scale and sits under it, so clicking a time picks it. Its facts are read out by the scrubber and listed in the hours sheet. */}
            <div className="relative h-[4.75rem] text-foreground" aria-hidden="true">
              <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-background" />
              <ol className="absolute inset-0">
                {hours.map((hr, i) => {
                  const sel = i === hourIndex;
                  return (
                    <li
                      key={hr.time}
                      className={`absolute top-0 flex w-11 -translate-x-1/2 flex-col items-center gap-1.5 pt-2 text-xs leading-none ${onPhone(i) ? "" : "max-lg:hidden"} ${sel ? "font-bold" : day > 0 || i >= week.passed ? "" : "text-muted-foreground"}`}
                      style={{ left: at(i) }}
                    >
                      <span className={isBest(hr.time) ? "rounded-full bg-window px-1.5 py-1 font-bold text-primary-foreground" : sel ? "rounded-full bg-foreground px-1.5 py-1 font-bold text-background" : options.has(hr.time) ? "rounded-full px-1.5 py-1 font-bold ring-1 ring-current" : "py-1"}>{shortHour(hr.time)}</span>
                      <SvgIcon svg={getConditionIcon(hr.weatherCode, "h-4 w-4", isNightHour(hr.time, b.daily.sunrise, b.daily.sunset))} />
                      <span className="font-semibold">{tempDisplay(hr.temperature, prefs.celsius).replace(/[FC]$/, "")}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <Scrubber
              count={hours.length}
              value={hourIndex}
              onChange={actions.selectHour}
              valueText={`${hourLabel(h.time)}, ${bandWord(bands.get(h.time))}, ${temp}, ${getConditionLabel(h.weatherCode)}${isBest(h.time) ? ", best time" : options.has(h.time) ? `, ${options.get(h.time)}` : ""}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
