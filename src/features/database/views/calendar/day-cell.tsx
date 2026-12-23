import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { KeyboardEvent } from "react";
import type { DatabaseRow } from "../../../../lib/types";
import type { CalendarActions } from "./calendar-actions";
import { DayMore } from "./day-more";
import { dayLabel } from "./model/calendar-month";
import { RowChip } from "./row-chip";

const CHIPS = 3;

interface DayCellProps {
  day: string;
  rows: DatabaseRow[];
  isToday: boolean;
  isOutside: boolean;
  isSelected: boolean;
  actions: CalendarActions;
  onSelect: (day: string) => void;
  onKey: (event: KeyboardEvent, day: string) => void;
}

export function DayCell({ day, rows, isToday, isOutside, isSelected, actions, onSelect, onKey }: DayCellProps) {
  const classes = ["db-cal-day", isToday && "db-cal-today", isOutside && "db-cal-outside", isSelected && "db-cal-selected"];
  return (
    <div
      role="gridcell"
      className={classes.filter(Boolean).join(" ")}
      tabIndex={isSelected ? 0 : -1}
      data-day={day}
      aria-label={`${dayLabel(day)}, ${rows.length} pages`}
      aria-selected={isSelected}
      onClick={() => onSelect(day)}
      onKeyDown={(event) => onKey(event, day)}
      {...actions.dragging.dropProps(day)}
    >
      <div className="db-cal-top">
        <span className="db-cal-number">{Number(day.slice(8))}</span>
        {actions.canAdd && (
          <button type="button" className="db-icon-button db-cal-add" tabIndex={-1} aria-label={`Add on ${dayLabel(day)}`} onClick={() => actions.addOn(day)}>
            <HugeiconsIcon icon={Add01Icon} size={13} strokeWidth={1.8} />
          </button>
        )}
      </div>
      <div className="db-cal-chips">
        {rows.slice(0, CHIPS).map((row) => (
          <RowChip key={row.node.id} row={row} day={day} actions={actions} />
        ))}
        {rows.length > CHIPS && <DayMore rows={rows} hiddenCount={rows.length - CHIPS} day={day} actions={actions} />}
      </div>
      {rows.length > 0 && <span className="db-cal-dot" aria-hidden="true" />}
    </div>
  );
}
