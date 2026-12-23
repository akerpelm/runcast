import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { syncFeedback } from "@/lib/sync";
import { ConditionsStrip } from "./conditions-strip";
import { ErrorState } from "./error-state";
import { Hero } from "./hero";
import { KitList } from "./kit-list";
import { KitQuestion } from "./kit-question";
import { LogRow } from "./log-row";
import { MoreFacts } from "./more-facts";
import { LAYER_EVENT } from "./notify";
import { PaceRows } from "./pace-rows";
import { Skeleton } from "./skeleton";
import { TodayContext } from "./today-context";
import { useTodayState } from "./use-today-state";
import { Verdict } from "./verdict";

// If the drawers can't load, the page carries on without them.
const SheetLayer = lazy<ComponentType>(() => import("./sheet-layer").then((m) => ({ default: m.SheetLayer }), () => ({ default: () => null })));

function TodayScreen({ embed }: { embed: boolean }) {
  const state = useTodayState(embed);
  const [layerWanted, setLayerWanted] = useState(false);

  // External signals: idle time warms the sheet layer; toasts and the footer's
  // "Log a run" link ask for it directly.
  useEffect(() => {
    if (embed) return;
    syncFeedback();
    const want = () => setLayerWanted(true);
    window.addEventListener(LAYER_EVENT, want);
    const hasIdle = typeof requestIdleCallback === "function";
    const idle = hasIdle ? requestIdleCallback(want, { timeout: 4000 }) : setTimeout(want, 2500);
    return () => {
      window.removeEventListener(LAYER_EVENT, want);
      if (hasIdle) cancelIdleCallback(idle as number);
      else clearTimeout(idle);
    };
  }, [embed]);

  const openLog = state.status === "ready" ? state.actions.openSheet : null;
  useEffect(() => {
    if (!openLog) return;
    const onOpen = () => openLog("log");
    window.addEventListener("runcast:open-feedback", onOpen);
    return () => window.removeEventListener("runcast:open-feedback", onOpen);
  }, [openLog]);

  if (state.status === "loading") return <Skeleton />;
  if (state.status === "error") return <ErrorState retry={state.retry} />;

  const { view, actions } = state;
  return (
    <TodayContext.Provider value={{ view, actions }}>
      {/* The road is always tarmac, whichever theme the rest of the site uses. */}
      <main data-halo-recess className="dark bg-background text-foreground">
        {/* The page's h1 is the server-rendered "Should I run today?" below the app, so search engines see it without JavaScript. */}
        <p className="sr-only" aria-live="polite">{view.updating ? "Updating forecast…" : ""}</p>
        <Hero />
        <ConditionsStrip />
        <Verdict />
        {!embed && <KitQuestion />}
        <div className="road-more">
          <div className="min-w-0">
            <PaceRows />
            {!embed && <LogRow />}
          </div>
          <div className="min-w-0">
            <KitList />
            <MoreFacts />
          </div>
        </div>
      </main>
      {!embed && (layerWanted || view.sheet) && (
        <Suspense fallback={null}>
          <SheetLayer />
        </Suspense>
      )}
    </TodayContext.Provider>
  );
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
});

/** The Today screen as one React island. */
export function TodayApp({ embed = false }: { embed?: boolean }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TodayScreen embed={embed} />
    </QueryClientProvider>
  );
}
