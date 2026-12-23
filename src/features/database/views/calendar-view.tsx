import { useMemo } from "react";
import { findColumn } from "../model/field-ref";
import { placeRows, weekStartFor } from "../model/month-grid";
import { readValue } from "../model/read-value";
import { useDatabaseStore } from "../store";
import { CalendarHeader } from "./calendar/calendar-header";
import { DayCell } from "./calendar/day-cell";
import { DayList } from "./calendar/day-list";
import { dayAfterArrow, monthOf, weekdayLabels, weeksOf } from "./calendar/model/calendar-month";
import type { CalendarActions } from "./calendar/calendar-actions";
import { NoDateTray } from "./calendar/no-date-tray";
import { useCalendarDates } from "./calendar/use-calendar-dates";
import { useCalendarDrag } from "./calendar/use-calendar-drag";
import { addAndOpen } from "./shared/add-and-open";
import { useRowMenu } from "./shared/use-row-menu";
import { useShowCreated } from "./shared/use-show-created";
import type { DatabaseViewProps } from "./view-props";
import "./calendar/calendar.css";

export function CalendarView(props: DatabaseViewProps) {
  const { databaseId, config, columns, rows, today, locked, createdRowId, onCreatedShown, onConfig } = props;
  const dateColumn = findColumn(columns, config.dateField ?? "date") ?? columns[0];
  const canEdit = dateColumn.kind !== "edited";
  const { gridRef, month, selected, select, showMonth, onDayKey } = useCalendarDates(today, rows, dateColumn, createdRowId);
  const placed = useMemo(() => placeRows(rows, columns, dateColumn.ref), [rows, columns, dateColumn.ref]);
  const undated = useMemo(
    () => rows.filter((row) => {
      const value = readValue(row, dateColumn);
      return value.kind === "date" && !value.date;
    }),
    [rows, dateColumn],
  );
  const weeks = weeksOf(month, weekStartFor());
  const { openMenu, rowMenu } = useRowMenu(databaseId, rows);
  const setDay = (rowId: number, day: string) => useDatabaseStore.getState().setCell(databaseId, rowId, dateColumn.ref, day || null);
  const dragging = useCalendarDrag(setDay);
  useShowCreated(gridRef, createdRowId, onCreatedShown);

  const actions: CalendarActions = {
    canEdit,
    canAdd: canEdit,
    dragging,
    openMenu,
    addOn: (day) => void addAndOpen(props, { ref: dateColumn.ref, key: day }),
    shiftDay: (rowId, day, key) => {
      const next = dayAfterArrow(day, key);
      if (!next) return false;
      setDay(rowId, next);
      select(next);
      return true;
    },
  };

  return (
    <div ref={gridRef} className="db-cal">
      <CalendarHeader
        month={month}
        dateColumns={columns.filter((column) => column.kind === "date" || column.kind === "edited")}
        dateRef={dateColumn.ref}
        locked={locked}
        onMonth={showMonth}
        onToday={() => select(today)}
        onDateField={(dateField) => onConfig({ ...config, dateField })}
      />
      <div className="db-cal-grid" role="grid" aria-label="Calendar">
        <div className="db-cal-week" role="row">
          {weekdayLabels(weeks[0]).map((name) => (
            <span key={name} className="db-cal-weekday" role="columnheader">{name}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="db-cal-week" role="row">
            {week.map((day) => (
              <DayCell
                key={day}
                day={day}
                rows={placed.get(day) ?? []}
                isToday={day === today}
                isOutside={monthOf(day) !== month}
                isSelected={day === selected}
                actions={actions}
                onSelect={select}
                onKey={(event, from) => (event.key === "Enter" && event.target === event.currentTarget && canEdit ? actions.addOn(from) : onDayKey(event, from))}
              />
            ))}
          </div>
        ))}
      </div>
      <DayList day={selected} rows={placed.get(selected) ?? []} actions={actions} />
      <NoDateTray rows={undated} createdRowId={createdRowId} actions={actions} />
      {rowMenu}
    </div>
  );
}
