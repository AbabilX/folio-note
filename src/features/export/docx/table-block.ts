import type { JSONContent } from "@tiptap/react";
import { Paragraph, Table, TableCell, TableRow, WidthType } from "docx";
import { cellFillHex } from "./docx-colors";
import type { BlockContext } from "./docx-types";

const HEADER_FILL = "F1F1EF";
const ALIGNS = ["left", "center", "right"] as const;

function cellAlign(cell: JSONContent): BlockContext["align"] {
  return ALIGNS.find((align) => align === cell.attrs?.align);
}

function cellFill(cell: JSONContent): string | undefined {
  return cellFillHex(cell.attrs?.background) ?? (cell.type === "tableHeader" ? HEADER_FILL : undefined);
}

function tableCell(cell: JSONContent, context: BlockContext): TableCell {
  const inner = { ...context, level: 0, quoted: false, align: cellAlign(cell) };
  const blocks = (cell.content ?? []).flatMap((child) => context.renderBlock(child, inner));
  const fill = cellFill(cell);
  return new TableCell({
    children: blocks.length ? blocks : [new Paragraph("")],
    shading: fill ? { fill } : undefined,
  });
}

function isHeaderRow(row: JSONContent): boolean {
  return !!row.content?.length && row.content.every((cell) => cell.type === "tableHeader");
}

function tableRow(row: JSONContent, index: number, context: BlockContext): TableRow {
  const cells = (row.content ?? []).map((cell) => tableCell(cell, context));
  return new TableRow({ children: cells, tableHeader: index === 0 && isHeaderRow(row) });
}

export function tableBlock(table: JSONContent, context: BlockContext): Table[] {
  const rows = (table.content ?? []).map((row, index) => tableRow(row, index, context));
  if (!rows.length) return [];
  return [new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })];
}
