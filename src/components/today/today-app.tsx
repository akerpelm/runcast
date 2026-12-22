import { lazy, Suspense, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { syncFeedback } from "@/lib/sync";
import { ConditionsGrid } from "./conditions-grid";
import { DayTabs } from "./day-tabs";
import { Dock } from "./dock";
import { ErrorState } from "./error-state";
import { Hero } from "./hero";
import { LogRow } from "./log-row";
import { LAYER_EVENT } from "./notify";
import { PaceRows } from "./pace-rows";
import { Skeleton } from "./skeleton";
import { RunOptions } from "./run-options";
import { RunsHotRow } from "./runs-hot-row";
import { TodayContext } from "./today-context";
import { useTodayState } from "./use-today-state";
import { WorkdaySwitch } from "./workday-switch";

const SheetLayer = lazy(() => import("./sheet-layer").then((m) => ({ default: m.SheetLayer })));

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
      <main data-halo-recess className="bg-background">
        {/* The page's h1 is the server-rendered "Should I run today?" below the app, so search engines see it without JavaScript. */}
        <p className="sr-only" aria-live="polite">{view.updating ? "Updating forecast…" : ""}</p>
        <Hero />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-2 lg:grid-cols-[minmax(0,1fr)_auto]">
            <DayTabs />
            <div className="lg:col-span-2"><RunOptions /></div>
            <WorkdaySwitch />
          </div>
          <div className="mt-7 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
            <div className="min-w-0">
              <PaceRows />
              <RunsHotRow />
              {!embed && <LogRow />}
            </div>
            <div className="hidden lg:block">
              <ConditionsGrid />
            </div>
          </div>
        </div>
      </main>
      {!embed && <Dock />}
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
