import { useEffect, useRef, type KeyboardEvent } from "react";
import { dateParts } from "./model/calendar-date";
import { dateForKey } from "./model/key-move";
import { monthWeeks } from "./model/month-grid";
import { MONTH_NAMES, WEEK_HEADINGS } from "./model/month-names";

interface DayGridProps {
  focused: string;
  value: string | null;
  today: string;
  onFocusDay: (date: string) => void;
  onPick: (date: string) => void;
}

function dayName(date: string): string {
  const { year, month, day } = dateParts(date);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function DayGrid({ focused, value, today, onFocusDay, onPick }: DayGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const takesFocus = useRef(true);

  useEffect(() => {
    if (!takesFocus.current) return;
    takesFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true });
  }, [focused]);

  function moveByKey(event: KeyboardEvent) {
    const next = dateForKey(focused, event.key);
    if (!next) return;
    event.preventDefault();
    takesFocus.current = true;
    onFocusDay(next);
  }

  return (
    <div ref={gridRef} className="month-picker-grid" role="group" aria-label="Days" onKeyDown={moveByKey}>
      {WEEK_HEADINGS.map((heading) => (
        <span key={heading} className="month-picker-weekday">
          {heading}
        </span>
      ))}
      {monthWeeks(focused)
        .flat()
        .map((date, index) =>
          date === null ? (
            <span key={`blank-${index}`} />
          ) : (
            <button
              type="button"
              key={date}
              className="month-picker-day"
              tabIndex={date === focused ? 0 : -1}
              aria-label={dayName(date)}
              aria-pressed={date === value}
              aria-current={date === today ? "date" : undefined}
              onClick={() => onPick(date)}
            >
              {dateParts(date).day}
            </button>
          ),
        )}
    </div>
  );
}
