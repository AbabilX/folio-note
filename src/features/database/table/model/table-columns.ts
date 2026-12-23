import { orderedColumns, shownColumns } from "../../model/column-visibility";
import type { Column, ColumnKind } from "../../model/field-ref";
import { titleFirst } from "../../model/reorder-fields";
import type { ViewConfig } from "../../model/view-config";
import { reorder } from "../../../sidebar/essentials/drag/sort-math";

type Widths = ViewConfig["widths"];

const MIN_WIDTH = 60;
const MAX_WIDTH = 1200;
const LAST_WIDTH = 44;

const WIDTHS: Record<ColumnKind, number> = {
  title: 280,
  status: 140,
  tags: 200,
  edited: 130,
  text: 220,
  number: 120,
  select: 150,
  multi_select: 200,
  date: 140,
  checkbox: 100,
  url: 200,
};

export function tableColumns(columns: Column[], config: ViewConfig): Column[] {
  return titleFirst(shownColumns(columns, config));
}

export function moveColumn(config: ViewConfig, columns: Column[], from: number, to: number): ViewConfig {
  const target = Math.max(1, to);
  if (from === 0 || from === target) return config;
  const shown = reorder(tableColumns(columns, config), from, target).map((column) => column.ref);
  const moved = shown[target];
  const order = orderedColumns(columns, config)
    .map((column) => column.ref)
    .filter((ref) => ref !== moved);
  order.splice(order.indexOf(shown[target - 1]) + 1, 0, moved);
  return { ...config, order };
}

export function clampWidth(width: number): number {
  return Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));
}

export function columnWidth(column: Column, widths: Widths): number {
  return widths[column.ref] ?? WIDTHS[column.kind];
}

export function gridTemplate(columns: Column[], widths: Widths): string {
  return [...columns.map((column) => `${columnWidth(column, widths)}px`), `minmax(${LAST_WIDTH}px, 1fr)`].join(" ");
}

export function tableWidth(columns: Column[], widths: Widths): number {
  return columns.reduce((total, column) => total + columnWidth(column, widths), LAST_WIDTH);
}
