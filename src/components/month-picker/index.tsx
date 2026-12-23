import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { DayGrid } from "./day-grid";
import { addMonths, dateParts, isRealDate } from "./model/calendar-date";
import { MONTH_NAMES } from "./model/month-names";
import "./month-picker.css";

interface MonthPickerProps {
  value: string | null;
  onPick: (date: string | null) => void;
  today: string;
}

const ARROWS = [
  { label: "Previous month", step: -1, icon: ArrowLeft01Icon },
  { label: "Next month", step: 1, icon: ArrowRight01Icon },
];

export function MonthPicker({ value, onPick, today }: MonthPickerProps) {
  const [focused, setFocused] = useState(value && isRealDate(value) ? value : today);
  const { year, month } = dateParts(focused);

  return (
    <div className="month-picker">
      <div className="month-picker-head">
        <span className="month-picker-title" aria-live="polite">
          {MONTH_NAMES[month - 1]} {year}
        </span>
        {ARROWS.map((arrow) => (
          <button type="button" key={arrow.label} className="month-picker-arrow" aria-label={arrow.label} onClick={() => setFocused(addMonths(focused, arrow.step))}>
            <HugeiconsIcon icon={arrow.icon} size={16} strokeWidth={1.8} />
          </button>
        ))}
      </div>
      <DayGrid focused={focused} value={value} today={today} onFocusDay={setFocused} onPick={onPick} />
      <div className="month-picker-foot">
        <button type="button" className="month-picker-action" onClick={() => onPick(today)}>
          Today
        </button>
        {value && (
          <button type="button" className="month-picker-action month-picker-remove" onClick={() => onPick(null)}>
            Remove date
          </button>
        )}
      </div>
    </div>
  );
}
