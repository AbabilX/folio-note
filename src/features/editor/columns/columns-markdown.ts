import { linesOutsideFences } from "../markdown/fence-lines";

const LAYOUT_OPEN = /^::::columns[ \t]*$/;
const LAYOUT_CLOSE = /^::::[ \t]*$/;
const COLUMN_OPEN = /^:::column[ \t]*$/;
const COLUMN_CLOSE = /^:::[ \t]*$/;

export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 3;

export interface ColumnsSource {
  raw: string;
  columns: string[];
}

interface ScanState {
  columns: string[];
  columnStart: number | null;
}

function readLine(lines: string[], index: number, state: ScanState): "done" | "bad" | "more" {
  const line = lines[index];
  if (state.columnStart === null) {
    if (COLUMN_OPEN.test(line)) state.columnStart = index + 1;
    else if (LAYOUT_CLOSE.test(line)) return "done";
    else if (line.trim() !== "") return "bad";
    return "more";
  }
  if (COLUMN_CLOSE.test(line)) {
    state.columns.push(lines.slice(state.columnStart, index).join("\n"));
    state.columnStart = null;
  } else if (LAYOUT_CLOSE.test(line) || COLUMN_OPEN.test(line) || LAYOUT_OPEN.test(line)) {
    return "bad";
  }
  return "more";
}

export function findColumns(src: string): ColumnsSource | undefined {
  const lines = src.split("\n");
  if (!LAYOUT_OPEN.test(lines[0])) return undefined;
  const state: ScanState = { columns: [], columnStart: null };
  const fenceFree = new Set(linesOutsideFences(lines, 1));
  for (let index = 1; index < lines.length; index += 1) {
    if (!fenceFree.has(index)) continue;
    const step = readLine(lines, index, state);
    if (step === "bad") return undefined;
    if (step === "more") continue;
    if (state.columns.length < MIN_COLUMNS || state.columns.length > MAX_COLUMNS) return undefined;
    const used = lines.slice(0, index + 1).join("\n");
    return { raw: index < lines.length - 1 ? `${used}\n` : used, columns: state.columns };
  }
  return undefined;
}

export function columnsMarkdown(columnBodies: string[]): string {
  const columns = columnBodies.map((body) => `:::column\n${body}\n:::`);
  return `::::columns\n${columns.join("\n")}\n::::`;
}
