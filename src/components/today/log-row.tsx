import { useToday } from "./today-context";

/** The quiet "log a run" control under the paces. */
export function LogRow() {
  const { view, actions } = useToday();
  return (
    <div className="mt-6 flex items-center justify-between gap-4 border-t-2 border-dashed border-hair pt-4">
      <p className="text-[0.95rem] text-muted-foreground">{view.logged ? "Today's run is logged." : "Ran today? A quick log helps tune your kit picks."}</p>
      <button type="button" onClick={() => actions.openSheet("log")} className="press min-h-11 shrink-0 border-2 border-foreground px-5 text-sm font-semibold hover:bg-foreground hover:text-background">
        {view.logged ? "View log" : "Log run"}
      </button>
    </div>
  );
}
