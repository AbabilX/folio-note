import type { KeyboardEvent } from "react";
import { IS_MAC } from "../../../../lib/shortcuts/platform";
import type { DatabaseRow } from "../../../../lib/types";
import { RowTitle } from "../../cells/row-title";
import { openPage } from "../shared/open-page";
import type { CalendarActions } from "./calendar-actions";

export function RowChip({ row, day, actions }: { row: DatabaseRow; day: string; actions: CalendarActions }) {
  const canMove = actions.canEdit && !row.node.locked;

  function handleKeys(event: KeyboardEvent) {
    event.stopPropagation();
    if (!canMove || !day || !(IS_MAC ? event.metaKey : event.ctrlKey)) return;
    if (actions.shiftDay(row.node.id, day, event.key)) event.preventDefault();
  }

  return (
    <button
      type="button"
      className="db-cal-chip"
      data-row-id={row.node.id}
      {...actions.dragging.chipProps(row.node.id, canMove)}
      onClick={(event) => {
        event.stopPropagation();
        openPage(row, event);
      }}
      onContextMenu={(event) => actions.openMenu(event, row.node.id)}
      onKeyDown={handleKeys}
    >
      <RowTitle node={row.node} />
    </button>
  );
}
