import { ConditionsList } from "./conditions-list";
import { HourTable } from "./hour-table";
import { RunWindows } from "./run-windows";

const sectionTitle = "section-title";

export function HoursSheet() {
  return (
    <>
      <div className="mb-4 space-y-2 text-sm text-muted-foreground">
        <p>The bar under each hour shows how good it is for running, compared with the rest of the day. Longer is better.</p>
      </div>
      <HourTable />
      <h3 className={`mt-6 ${sectionTitle}`}>Run windows</h3>
      <RunWindows />
      <h3 className={`mt-6 mb-3 ${sectionTitle}`}>Conditions</h3>
      <ConditionsList />
    </>
  );
}
