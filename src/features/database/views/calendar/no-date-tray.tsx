import type { DatabaseRow } from "../../../../lib/types";
import { MoreButton } from "../shared/more-button";
import { usePagedRows } from "../shared/use-paged-rows";
import type { CalendarActions } from "./calendar-actions";
import { RowChip } from "./row-chip";
import { NO_DATE } from "./use-calendar-drag";

export function NoDateTray({ rows, createdRowId, actions }: { rows: DatabaseRow[]; createdRowId: number | null; actions: CalendarActions }) {
  const { shown, hiddenCount, showMore } = usePagedRows(rows, 30, createdRowId);
  if (rows.length === 0 && !actions.dragging.drag) return null;
  return (
    <section className="db-cal-tray" aria-label="Pages with no date" {...actions.dragging.dropProps(NO_DATE)}>
      <span className="db-cal-tray-name">No date ({rows.length})</span>
      {shown.map((row) => (
        <RowChip key={row.node.id} row={row} day={NO_DATE} actions={actions} />
      ))}
      <MoreButton count={hiddenCount} onMore={showMore} />
    </section>
  );
}
