import * as XLSX from "xlsx";

export interface SheetGrid {
  rows: string[][];
  columnCount: number;
  totalRows: number;
}

export function columnLetter(index: number): string {
  let letters = "";
  let remaining = index + 1;
  while (remaining > 0) {
    const digit = (remaining - 1) % 26;
    letters = String.fromCharCode(65 + digit) + letters;
    remaining = Math.floor((remaining - 1) / 26);
  }
  return letters;
}

export function sheetToGrid(sheet: XLSX.WorkSheet, maxRows: number): SheetGrid {
  const allRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "", blankrows: true });
  const rows = allRows.slice(0, maxRows).map((row) => row.map((cell) => String(cell ?? "")));
  const columnCount = rows.reduce((widest, row) => Math.max(widest, row.length), 0);
  const fullRange = sheet["!fullref"];
  const totalRows = fullRange ? XLSX.utils.decode_range(fullRange).e.r + 1 : allRows.length;
  return { rows, columnCount, totalRows };
}
