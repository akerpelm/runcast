import { useState } from "react";
import { EFFORTS, EFFORT_LABELS, MILE_KM, parsePace, type EffortLevel } from "@/lib/state";
import { paceForDisplay, paceUnit } from "@/lib/display";
import { formatPace } from "@/lib/formulas/pace";
import { paceAdjLabel, paceTitle } from "@/lib/today/model";
import { useToday } from "./today-context";

/** Type a pace straight into its row; it saves when you leave the field. */
function PaceField({ effort, onError }: { effort: EffortLevel; onError: (message: string | null) => void }) {
  const { view, actions } = useToday();
  const { prefs } = view;
  const saved = prefs.paces[effort] > 0 ? formatPace(paceForDisplay(prefs.paces[effort], prefs.metric)) : "";
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState(false);

  function commit() {
    if (draft === null) return;
    const raw = draft.trim();
    const parsed = raw ? parsePace(raw, prefs.metric) : 0;
    if (raw && parsed <= 0) {
      setBad(true);
      onError("Use minutes and seconds, like 8:30.");
      return;
    }
    // An untouched value is left alone, so km rounding never creeps.
    if (raw !== saved) actions.savePaces({ ...prefs.paces, [effort]: prefs.metric ? Math.round(parsed * MILE_KM) : parsed });
    setDraft(null);
    setBad(false);
    onError(null);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="min:sec"
      aria-label={`Your ${EFFORT_LABELS[effort].toLowerCase()} pace, minutes and seconds ${paceUnit(prefs.metric)}`}
      aria-invalid={bad}
      aria-describedby={bad ? "pace-note" : undefined}
      value={draft ?? saved}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setDraft(e.target.value);
        setBad(false);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(null);
          setBad(false);
          onError(null);
        }
      }}
      className={`h-11 w-19 rounded-lg border bg-card px-1 text-center text-base text-card-foreground placeholder:text-sm placeholder:text-muted-foreground ${bad ? "border-error" : "border-input"}`}
    />
  );
}

/** Your pace beside today's. Choosing an effort also re-dresses the kit. */
export function PaceRows() {
  const { view, actions } = useToday();
  const { b, prefs } = view;
  const [error, setError] = useState<string | null>(null);
  const unit = paceUnit(prefs.metric);
  const byEffort = new Map(b.adjustedPaces.map((p) => [p.effort, p]));
  const columns = "grid grid-cols-[minmax(0,1fr)_4.75rem_7.25rem] items-center gap-2 sm:gap-4";

  return (
    <section aria-labelledby="paces-title">
      <h2 id="paces-title" className="section-title">{paceTitle(view.dayLabel)}</h2>
      <p id="pace-note" aria-live="polite" className={`mt-1 min-h-[1lh] text-[0.95rem] ${error ? "font-semibold text-error" : "text-muted-foreground"}`}>
        {error ?? (view.embed ? `Sample paces. ${paceAdjLabel(b.paceAdjustment, b.hour.windSpeed)}` : paceAdjLabel(b.paceAdjustment, b.hour.windSpeed))}
      </p>
      <div className={`${columns} mt-3 text-sm text-muted-foreground`} aria-hidden="true">
        <span>Effort</span>
        <span className="text-center">Your pace</span>
        <span className="pr-3 text-right">Adjusted</span>
      </div>
      <ul className="-mx-3 mt-1" aria-label="Efforts. Choosing one adjusts your kit.">
        {EFFORTS.map((e) => {
          const on = e === prefs.effort;
          const p = byEffort.get(e);
          return (
            <li key={e} className={`${columns} rounded-xl pl-3 ${on ? "bg-pick text-pick-ink" : "hover:bg-muted"}`}>
              <button type="button" aria-pressed={on} onClick={() => actions.selectEffort(e)} className="press flex min-h-14 items-center gap-3 rounded-xl text-left">
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-current" : "border-input"}`} aria-hidden="true">
                  {on && <span className="h-2.5 w-2.5 rounded-full bg-current" />}
                </span>
                <span className="truncate text-lg font-semibold">{EFFORT_LABELS[e]}</span>
              </button>
              {view.embed ? <span className="text-center">{p?.base}</span> : <PaceField effort={e} onError={setError} />}
              <span className="pr-6 text-right whitespace-nowrap">
                {p ? (
                  <>
                    <span className="sr-only">Adjusted </span>
                    <span className={`font-(family-name:--face-display) leading-none font-semibold tracking-[-0.03em] ${p.adjusted.length > 5 ? "text-base" : "text-xl"}`}>{p.adjusted}</span>
                    {p.adjusted.length <= 5 && <span className="ml-1 text-sm">{unit}</span>}
                  </>
                ) : (
                  <span aria-hidden="true">–</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
