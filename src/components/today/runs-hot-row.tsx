import { Switch } from "./switch";
import { useToday } from "./today-context";

/** Sits with the efforts because, like them, it changes the kit. */
export function RunsHotRow() {
  const { view, actions } = useToday();
  return (
    <div className="mt-4 flex items-center justify-between gap-4 border-t border-hair pt-4">
      <span id="kit-runs-hot" className="font-semibold">I run hot<span className="block text-sm font-normal text-muted-foreground">Dress about 5° lighter</span></span>
      <Switch checked={view.prefs.runsHot} onChange={actions.setRunsHot} labelledBy="kit-runs-hot" />
    </div>
  );
}
