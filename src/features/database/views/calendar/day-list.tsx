import type { DatabaseRow } from "../../../../lib/types";
import { MoreButton } from "../shared/more-button";
import { NewButton } from "../shared/new-button";
import { usePagedRows } from "../shared/use-paged-rows";
import type { CalendarActions } from "./calendar-actions";
import { dayLabel } from "./model/calendar-month";
import { RowChip } from "./row-chip";

export function DayList({ day, rows, actions }: { day: string; rows: DatabaseRow[]; actions: CalendarActions }) {
  const { shown, hiddenCount, showMore } = usePagedRows(rows, 30, null);
  return (
    <section className="db-cal-daylist" aria-label={dayLabel(day)}>
      <span className="db-cal-tray-name">{dayLabel(day)}</span>
      {shown.map((row) => (
        <RowChip key={row.node.id} row={row} day={day} actions={actions} />
      ))}
      {rows.length === 0 && <span className="db-view-hint">No pages on this day</span>}
      <MoreButton count={hiddenCount} onMore={showMore} />
      {actions.canAdd && <NewButton onClick={() => actions.addOn(day)} />}
    </section>
  );
}
