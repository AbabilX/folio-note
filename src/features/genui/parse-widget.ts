export type Cell = string | number;
const SERIES_TYPES = ["metrics", "details", "bars", "pie", "area", "line", "comparison"] as const;
export const WIDGET_TYPES = [...SERIES_TYPES, "table", "dashboard"] as const;
export const MAX_SOURCE_LENGTH = 65536;
interface Base { version: 1; title: string }
export interface Series extends Base {
  type: (typeof SERIES_TYPES)[number];
  items: { label: string; value: Cell; previous?: number }[];
}
export interface DataTable extends Base {
  type: "table";
  columns: string[];
  rows: Cell[][];
}
export type Panel = Series | DataTable;
export type Widget = Panel | (Base & { type: "dashboard"; widgets: Panel[] });

function shortText(value: unknown, limit: number) {
  return typeof value === "string" && value.length <= limit && value.trim() !== "";
}

function cell(value: unknown) {
  return Number.isFinite(value) || shortText(value, 2000);
}

function validPanel(panel: Panel) {
  if (panel?.version !== 1 || !shortText(panel.title, 200)) return false;
  if (panel.type === "table") {
    const { columns, rows } = panel;
    return Object.keys(panel).length === 5 && Array.isArray(columns) &&
      columns.length > 0 && columns.length <= 12 && columns.every(name => shortText(name, 100)) &&
      Array.isArray(rows) && rows.length <= 1000 &&
      rows.every(row => Array.isArray(row) && row.length === columns.length && row.every(cell));
  }
  const { type, items } = panel;
  if (!SERIES_TYPES.includes(type)) return false;
  if (Object.keys(panel).length !== 4 || !Array.isArray(items) || !items.length || items.length > 100) return false;
  return items.every(item => {
    if (!shortText(item?.label, 200)) return false;
    if (type === "comparison") {
      return Object.keys(item).length === 3 && Number.isFinite(item.previous) && item.previous! >= 0 &&
        typeof item.value === "number" && Number.isFinite(item.value) && item.value >= 0;
    }
    if (Object.keys(item).length !== 2) return false;
    if (type === "metrics" || type === "details") return cell(item.value);
    return typeof item.value === "number" && Number.isFinite(item.value) && item.value >= 0;
  });
}

export function parseWidget(source: string): Widget | null {
  if (source.length > MAX_SOURCE_LENGTH) return null;
  try {
    const widget = JSON.parse(source);
    if (widget?.type !== "dashboard") return validPanel(widget) ? widget : null;
    const panels = widget.widgets;
    return widget.version === 1 && shortText(widget.title, 200) && Object.keys(widget).length === 4 &&
      Array.isArray(panels) && panels.length > 0 && panels.length <= 12 && panels.every(validPanel)
      ? widget : null;
  } catch {
    return null;
  }
}
