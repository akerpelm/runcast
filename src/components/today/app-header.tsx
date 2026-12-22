import { pinIcon } from "@/lib/icons";
import { SvgIcon } from "./svg-icon";
import { useToday } from "./today-context";
import { Wordmark } from "./wordmark";

const GEAR = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`;

export function AppHeader() {
  const { view, actions } = useToday();

  return (
    <header className="relative z-20 w-full" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {view.embed ? (
          <a href="https://shouldirun.today/" target="_blank" rel="noopener" className="flex min-h-11 items-center">
            <Wordmark />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <a href="/" className="flex min-h-11 items-center rounded-lg"><Wordmark /></a>
        )}

        {view.embed ? (
          <p className="flex min-w-0 items-center gap-1.5 text-[0.95rem] font-semibold">
            <SvgIcon svg={pinIcon} className="inline-flex text-[var(--flag)]" />
            <span className="truncate">{view.location.name}</span>
          </p>
        ) : (
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => actions.openSheet("location")}
              className="press flex min-h-11 min-w-0 items-center gap-1.5 rounded-full border border-hair bg-card text-card-foreground px-3 text-[0.95rem] font-semibold hover:bg-muted"
            >
              <SvgIcon svg={pinIcon} className="inline-flex shrink-0 text-primary" />
              <span className="min-w-0 max-w-[11rem] truncate sm:max-w-[16rem]">{view.location.name}</span>
              {view.approximate && (
                <span className="shrink-0 text-sm font-medium text-muted-foreground">approx.</span>
              )}
              <span className="sr-only">, change location</span>
            </button>
            <button
              type="button"
              onClick={() => actions.openSheet("settings")}
              aria-label="Settings: units and appearance"
              className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/20"
            >
              <SvgIcon svg={GEAR} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
