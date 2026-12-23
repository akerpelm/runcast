import { useEffect, useMemo, useState } from "react";
import { localDateStr } from "@/lib/display";
import { buildEntry, storeEntry } from "@/lib/feedback";
import { forgetLooksThrough, loadDueLook, loadKitShift, lookTime, rememberLook, type KitAnswer, type Look } from "@/lib/kit-answers";
import { syncFeedback } from "@/lib/sync";
import { hourLabel, kitShiftNote } from "@/lib/today/model";
import { useToday } from "./today-context";

const ANSWERS: { value: KitAnswer; label: string }[] = [
  { value: "too-cold", label: "Too cold" },
  { value: "just-right", label: "Just right" },
  { value: "too-warm", label: "Too warm" },
  { value: "didnt-run", label: "Didn't run" },
];
const SETTLED_MS = 300;

/** One tap about the last run's kit, asked on the first visit after the hour they looked at. */
export function KitQuestion() {
  const { view, actions } = useToday();
  const { b, now, prefs, feedbackContext } = view;
  const [thanks, setThanks] = useState<string | null>(null);
  const today = localDateStr(now);
  const look = useMemo(() => loadDueLook(now), [today, now.getHours(), thanks, view.logged]);

  // Remember the hour they stop on, not every hour they drag past.
  useEffect(() => {
    const timer = setTimeout(() => rememberLook(buildEntry(b, feedbackContext), now), SETTLED_MS);
    return () => clearTimeout(timer);
  }, [b.hour.time, b.clothing.top, b.clothing.bottom, thanks]);

  function answer(asked: Look, feel: KitAnswer) {
    const before = view.kitShift;
    storeEntry({ ...asked, timestamp: new Date().toISOString(), clothingFeel: feel });
    forgetLooksThrough(asked.date);
    syncFeedback();
    actions.answersChanged();
    const after = loadKitShift();
    if (feel === "didnt-run") setThanks("Got it. Maybe next time.");
    else setThanks(after === before ? "Thanks, saved." : `Thanks. ${kitShiftNote(after, prefs.celsius) ?? "Your kit is back to the usual picks."}`);
  }

  if (thanks) {
    return <p tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })} className="road-ask font-bold outline-none">{thanks}</p>;
  }
  if (!look) return null;
  return (
    <section aria-labelledby="kit-question" className="road-ask">
      <div>
        <h2 id="kit-question" className="section-title">How was the kit?</h2>
        <p className="text-[0.95rem] text-muted-foreground">
          {look.date === today ? "Today" : "Yesterday"} at {hourLabel(lookTime(look))}: {look.recommended.clothingTop}, {look.recommended.clothingBottom.toLowerCase()}
        </p>
      </div>
      <div className="road-answers">
        {ANSWERS.map((a) => (
          <button key={a.value} type="button" onClick={() => answer(look, a.value)} className="press">{a.label}</button>
        ))}
      </div>
    </section>
  );
}
