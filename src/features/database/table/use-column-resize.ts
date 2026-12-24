import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { Column, FieldRef } from "../model/field-ref";
import type { ViewConfig } from "../model/view-config";
import { clampWidth, columnWidth, gridTemplate, tableWidth } from "./model/table-columns";

type Widths = ViewConfig["widths"];

const FIT_LIMIT = 600;

interface ColumnResizeInput {
  gridRef: RefObject<HTMLElement | null>;
  columns: Column[];
  widths: Widths;
  onWidths: (widths: Widths) => void;
}

function showWidths(grid: HTMLElement, columns: Column[], widths: Widths) {
  grid.style.setProperty("--db-columns", gridTemplate(columns, widths));
  grid.style.setProperty("--db-width", `${tableWidth(columns, widths)}px`);
}

function contentWidth(grid: HTMLElement, columns: Column[], widths: Widths, ref: FieldRef): number {
  const template = columns.map((column) => (column.ref === ref ? "max-content" : `${columnWidth(column, widths)}px`));
  grid.style.setProperty("--db-columns", [...template, "44px"].join(" "));
  const cells = Array.from(grid.querySelectorAll<HTMLElement>(`[data-ref="${ref}"]`));
  return Math.max(...cells.map((cell) => cell.offsetWidth));
}

export function useColumnResize({ gridRef, columns, widths, onWidths }: ColumnResizeInput) {
  function start(event: ReactPointerEvent<HTMLElement>, column: Column) {
    const grid = gridRef.current;
    if (!grid || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    const startX = event.clientX;
    const startWidth = columnWidth(column, widths);
    let next = widths;
    handle.setPointerCapture(event.pointerId);

    function follow(move: PointerEvent) {
      next = { ...widths, [column.ref]: clampWidth(startWidth + move.clientX - startX) };
      if (grid) showWidths(grid, columns, next);
    }
    function finish(end: PointerEvent) {
      handle.removeEventListener("pointermove", follow);
      handle.removeEventListener("pointerup", finish);
      handle.removeEventListener("pointercancel", finish);
      if (end.type === "pointercancel" && grid) showWidths(grid, columns, widths);
      else if (next !== widths) onWidths(next);
    }
    handle.addEventListener("pointermove", follow);
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", finish);
  }

  function fit(column: Column) {
    const grid = gridRef.current;
    if (!grid) return;
    const width = Math.min(FIT_LIMIT, contentWidth(grid, columns, widths, column.ref) + 2);
    const next = { ...widths, [column.ref]: clampWidth(width) };
    showWidths(grid, columns, next);
    onWidths(next);
  }

  return { start, fit };
}
