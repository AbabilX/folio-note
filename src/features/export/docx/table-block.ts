import type { JSONContent } from "@tiptap/react";
import { Paragraph, Table, TableCell, TableRow, WidthType } from "docx";
import type { BlockContext } from "./docx-types";

function tableCell(cell: JSONContent, context: BlockContext): TableCell {
  const inner = { ...context, level: 0, quoted: false };
  const blocks = (cell.content ?? []).flatMap((child) => context.renderBlock(child, inner));
  return new TableCell({
    children: blocks.length ? blocks : [new Paragraph("")],
    shading: cell.type === "tableHeader" ? { fill: "F1F1EF" } : undefined,
  });
}

function tableRow(row: JSONContent, context: BlockContext): TableRow {
  const cells = (row.content ?? []).map((cell) => tableCell(cell, context));
  return new TableRow({ children: cells });
}

export function tableBlock(table: JSONContent, context: BlockContext): Table[] {
  const rows = (table.content ?? []).map((row) => tableRow(row, context));
  if (!rows.length) return [];
  return [new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })];
}
