import type { JSONContent } from "@tiptap/react";
import type { DatabaseRow, DatabaseSnapshot } from "../../../lib/types";
import { cellText } from "../../database/model/cell-text";
import { listColumns, type Column } from "../../database/model/field-ref";
import { weekStartFor } from "../../database/model/month-grid";
import { parseViewConfig } from "../../database/model/view-config";
import { viewRows } from "../../database/model/view-rows";
import { tableColumns } from "../../database/table/model/table-columns";
import { toWebLink } from "../../editor/page-properties/link-value";

function textOf(row: DatabaseRow, column: Column): string {
  const text = cellText(row, column).replace(/\s*\n\s*/g, " ").trim();
  return column.kind === "title" ? text || "Untitled" : text;
}

function cell(type: "tableHeader" | "tableCell", text: string, isLink = false): JSONContent {
  const href = isLink ? toWebLink(text) : null;
  const marks = href ? [{ type: "link", attrs: { href } }] : undefined;
  return { type, content: [{ type: "paragraph", content: text ? [{ type: "text", text, marks }] : [] }] };
}

function shownPart({ fields, views, rows }: DatabaseSnapshot, today: string): { columns: Column[]; rows: DatabaseRow[] } {
  const columns = listColumns(fields);
  const [view] = views.filter(({ kind }) => kind === "table").sort((left, right) => left.position - right.position);
  if (!view) return { columns, rows };
  const config = parseViewConfig(view.config, columns, "table");
  return { columns: tableColumns(columns, config), rows: viewRows(rows, config, columns, { today, weekStart: weekStartFor() }, "") };
}

export function databaseTable(snapshot: DatabaseSnapshot, today: string): JSONContent {
  const { columns, rows } = shownPart(snapshot, today);
  const header = { type: "tableRow", content: columns.map((column) => cell("tableHeader", column.label)) };
  const lines = rows.map((row) => ({ type: "tableRow", content: columns.map((column) => cell("tableCell", textOf(row, column), column.kind === "url")) }));
  return { type: "table", content: [header, ...lines] };
}
