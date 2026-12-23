import { useState } from "react";
import type { PopupAnchor } from "../../../../lib/popup-position/place-popup";
import type { DatabaseRow } from "../../../../lib/types";
import { DatabasePopup } from "../../popup";
import type { CalendarActions } from "./calendar-actions";
import { dayLabel } from "./model/calendar-month";
import { RowChip } from "./row-chip";

const POPUP_LIMIT = 200;

export function DayMore({ rows, hiddenCount, day, actions }: { rows: DatabaseRow[]; hiddenCount: number; day: string; actions: CalendarActions }) {
  const [at, setAt] = useState<PopupAnchor | null>(null);

  return (
    <>
      <button
        type="button"
        className="db-cal-more"
        onClick={(event) => {
          event.stopPropagation();
          const { left, top, height } = event.currentTarget.getBoundingClientRect();
          setAt({ x: left, y: top, height: height + 4 });
        }}
        onKeyDown={(event) => event.stopPropagation()}
      >
        +{hiddenCount} more
      </button>
      {at && (
        <DatabasePopup label={dayLabel(day)} width={240} at={at} onClose={() => setAt(null)}>
          <div className="pm-heading">{dayLabel(day)}</div>
          <div className="db-cal-list" onDragEnd={() => setAt(null)}>
            {rows.slice(0, POPUP_LIMIT).map((row) => (
              <RowChip key={row.node.id} row={row} day={day} actions={actions} />
            ))}
          </div>
          {rows.length > POPUP_LIMIT && <p className="db-popup-note">{rows.length - POPUP_LIMIT} more are not listed. Use a list or table view.</p>}
        </DatabasePopup>
      )}
    </>
  );
}
