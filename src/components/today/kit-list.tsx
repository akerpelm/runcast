import { tempDisplay } from "@/lib/display";
import { EFFORT_LABELS } from "@/lib/state";
import { dressingFor, kitShiftNote } from "@/lib/today/model";
import { useToday } from "./today-context";

/** What to wear for the chosen hour, in full; the sheet has the reason for each piece. */
export function KitList() {
  const { view, actions } = useToday();
  const { b, prefs, embed } = view;
  const { bottom, bottomAlts, top, topAlts, accessories } = b.clothing;
  const target = tempDisplay(dressingFor(b.hour.apparentTemperature, prefs.effort, prefs.runsHot, view.kitShift), prefs.celsius);
  const learned = kitShiftNote(view.kitShift, prefs.celsius);
  const rows = [
    { label: "Torso", main: top, alts: topAlts },
    { label: "Legs", main: bottom, alts: bottomAlts },
    { label: "Extras", main: accessories.join(", ") || "None needed", alts: [] },
  ];
  return (
    <section aria-labelledby="kit-title" className="-mt-2.5">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="kit-title" className="section-title">What to wear</h2>
        {!embed && <button type="button" onClick={() => actions.openSheet("kit")} className="text-link">Why this kit</button>}
      </div>
      <p className="text-[0.95rem] text-muted-foreground">Dressed for {target}, {EFFORT_LABELS[prefs.effort].toLowerCase()} effort{prefs.runsHot ? ", runs hot" : ""}</p>
      {learned && <p className="text-[0.95rem] text-muted-foreground">{learned}</p>}
      <dl className="mt-3">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-3 border-t-2 border-dashed border-hair py-3">
            <dt className="text-sm text-muted-foreground">{r.label}</dt>
            <dd>
              <span className="block leading-snug font-bold">{r.main}</span>
              {r.alts.length > 0 && <span className="block text-sm text-muted-foreground">Or {r.alts.join(", ").toLowerCase()}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
