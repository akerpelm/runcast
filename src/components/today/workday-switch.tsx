import { Switch } from "./switch";
import { useToday } from "./today-context";

/** Keeps the suggested times clear of a 9 to 5. Weekends have no workday to plan around. */
export function WorkdaySwitch() {
  const { view, actions } = useToday();
  const weekend = [0, 6].includes(new Date(`${view.day}T12:00`).getDay());
  if (weekend || view.embed) return null;
  return (
    <div className="flex items-center justify-between gap-4 lg:col-start-2 lg:row-start-1">
      <span id="workday-label" className="text-[0.95rem]">Plan around a 9 to 5</span>
      <Switch checked={view.prefs.workday} onChange={actions.setWorkday} labelledBy="workday-label" />
    </div>
  );
}
