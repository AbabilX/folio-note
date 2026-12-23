import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Column, FieldRef } from "../../model/field-ref";
import { monthLabel, shiftMonth } from "./model/calendar-month";

interface CalendarHeaderProps {
  month: string;
  dateColumns: Column[];
  dateRef: FieldRef;
  locked: boolean;
  onMonth: (month: string) => void;
  onToday: () => void;
  onDateField: (ref: FieldRef) => void;
}

export function CalendarHeader({ month, dateColumns, dateRef, locked, onMonth, onToday, onDateField }: CalendarHeaderProps) {
  return (
    <div className="db-view-bar">
      <span className="db-cal-month" aria-live="polite">{monthLabel(month)}</span>
      <button type="button" className="db-icon-button" aria-label="Previous month" title="Previous month" onClick={() => onMonth(shiftMonth(month, -1))}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} />
      </button>
      <button type="button" className="db-button" onClick={onToday}>
        Today
      </button>
      <button type="button" className="db-icon-button" aria-label="Next month" title="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.8} />
      </button>
      {dateColumns.length > 1 && (
        <label className="db-view-pick">
          Date by
          <select className="db-select" value={dateRef} disabled={locked} onChange={(event) => onDateField(event.target.value as FieldRef)}>
            {dateColumns.map((column) => (
              <option key={column.ref} value={column.ref}>
                {column.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
