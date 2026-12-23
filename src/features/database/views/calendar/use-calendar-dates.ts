import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { DatabaseRow } from "../../../../lib/types";
import type { Column } from "../../model/field-ref";
import { readValue } from "../../model/read-value";
import { dayAfterArrow, monthOf } from "./model/calendar-month";

export function useCalendarDates(today: string, rows: DatabaseRow[], column: Column, createdRowId: number | null) {
  const [month, setMonth] = useState(() => monthOf(today));
  const [selected, setSelected] = useState(today);
  const gridRef = useRef<HTMLDivElement>(null);
  const wantsFocus = useRef(false);

  function select(day: string) {
    setSelected(day);
    setMonth(monthOf(day));
  }

  function showMonth(next: string) {
    setMonth(next);
    setSelected(monthOf(today) === next ? today : `${next}-01`);
  }

  function onDayKey(event: KeyboardEvent, day: string) {
    if (event.target !== event.currentTarget) return;
    const next = dayAfterArrow(day, event.key);
    if (!next) return;
    event.preventDefault();
    wantsFocus.current = true;
    select(next);
  }

  useEffect(() => {
    if (!wantsFocus.current) return;
    wantsFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${selected}"]`)?.focus();
  }, [selected]);

  useEffect(() => {
    const created = rows.find(({ node }) => node.id === createdRowId);
    const value = created && readValue(created, column);
    if (value?.kind === "date" && value.date) select(value.date);
  }, [createdRowId]);

  return { gridRef, month, selected, select, showMonth, onDayKey };
}
