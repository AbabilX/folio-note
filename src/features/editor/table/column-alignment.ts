import type { JSONContent } from "@tiptap/core";

type Align = "left" | "center" | "right" | null;

const ALIGNS = ["left", "center", "right"];

function alignOf(cell: JSONContent | undefined): Align {
  const align = cell?.attrs?.align;
  return ALIGNS.includes(align) ? (align as Align) : null;
}

function clearWinner(values: Align[]): Align {
  const counts = new Map<Align, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || (ranked[1] && ranked[1][1] === ranked[0][1])) return null;
  return ranked[0][0];
}

export function columnAlignment(rows: JSONContent[], column: number): Align {
  const headerCell = rows[0]?.content?.[column];
  const headerAlign = headerCell?.type === "tableHeader" ? alignOf(headerCell) : null;
  if (headerAlign) return headerAlign;
  const bodyRows = headerCell?.type === "tableHeader" ? rows.slice(1) : rows;
  const values = bodyRows.filter((row) => row.content?.[column]).map((row) => alignOf(row.content?.[column]));
  return clearWinner(values);
}

export function withColumnAlignments(table: JSONContent): JSONContent {
  const rows = table.content ?? [];
  const width = Math.max(0, ...rows.map((row) => row.content?.length ?? 0));
  const aligns = Array.from({ length: width }, (_, column) => columnAlignment(rows, column));
  const alignedRows = rows.map((row) => ({ ...row, content: row.content?.map((cell, column) => ({ ...cell, attrs: { ...cell.attrs, align: aligns[column] } })) }));
  return { ...table, content: alignedRows };
}
