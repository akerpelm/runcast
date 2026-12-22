import { tempDisplay } from "@/lib/display";
import { shirtIcon } from "@/lib/icons";
import { EFFORT_LABELS } from "@/lib/state";
import { dressingFor } from "@/lib/today/model";
import { SvgIcon } from "./svg-icon";
import { useToday } from "./today-context";

/** What to wear for the chosen hour, beside the verdict. Phones get one line; the sheet has the alternatives and reasons. */
export function HeroKit() {
  const { view, actions } = useToday();
  const { b, prefs, embed } = view;
  const { bottom, bottomAlts, top, topAlts, accessories } = b.clothing;
  const target = tempDisplay(dressingFor(b.hour.apparentTemperature, prefs.effort, prefs.runsHot), prefs.celsius);
  const rows = [
    { label: "Legs", main: bottom, alts: bottomAlts },
    { label: "Torso", main: top, alts: topAlts },
    { label: "Extras", main: accessories.join(", ") || "None needed", alts: [] },
  ];
  // One line has no room for optional pieces or asides in brackets; the sheet has them.
  const needed = accessories.filter((a) => !a.includes("(optional)")).map((a) => a.replace(/ \(.*\)$/, ""));
  const outfit = [bottom, top, ...needed].join(", ").toLowerCase();

  return (
    <>
      {!embed && (
        <button type="button" onClick={() => actions.openSheet("kit")} className="press mt-1 flex min-h-11 w-full items-start gap-2 text-left text-base leading-snug sm:items-center lg:hidden [@media(min-height:741px)]:mt-2">
          <SvgIcon svg={shirtIcon} className="inline-flex shrink-0 pt-0.5" />
          <span className="line-clamp-3 min-h-[3lh] sm:line-clamp-2 sm:min-h-0"><span className="font-semibold">Wear</span> {outfit}</span>
        </button>
      )}
      <section aria-labelledby="kit-title" className={`lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 ${embed ? "mt-3" : "max-lg:hidden"}`}>
        <div className="flex min-h-11 items-center justify-between gap-4">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h2 id="kit-title" className="section-title shrink-0">What to wear</h2>
            <p className="truncate text-sm">for {target}, {EFFORT_LABELS[prefs.effort].toLowerCase()} effort{prefs.runsHot ? ", runs hot" : ""}</p>
          </div>
          {!embed && <button type="button" onClick={() => actions.openSheet("kit")} className="press min-h-11 shrink-0 text-[0.95rem] font-semibold underline underline-offset-4">Why this kit</button>}
        </div>
        <dl>
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[4rem_1fr] items-baseline gap-x-3 border-t border-current/25 py-1.5">
              <dt className="text-sm">{r.label}</dt>
              {/* Capped, so the longest kit still clears the flag below; the sheet lists everything. */}
              <dd className="min-h-11">
                <span className={`leading-snug font-bold ${r.alts.length > 0 ? "block truncate text-lg" : "line-clamp-3"}`}>{r.main}</span>
                {r.alts.length > 0 && <span className="block truncate text-sm">Or {r.alts.join(", ").toLowerCase()}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
