const ENDS_CELL = [undefined, "\t", "\n"];

interface ReadCell {
  value: string;
  end: number;
}

function readQuoted(text: string, start: number): ReadCell | null {
  if (text[start] !== '"') return null;
  let close = text.indexOf('"', start + 1);
  while (close >= 0 && text[close + 1] === '"') close = text.indexOf('"', close + 2);
  if (close < 0 || !ENDS_CELL.includes(text[close + 1])) return null;
  return { value: text.slice(start + 1, close).replace(/""/g, '"'), end: close + 1 };
}

function readPlain(text: string, start: number): ReadCell {
  let end = start;
  while (!ENDS_CELL.includes(text[end])) end += 1;
  return { value: text.slice(start, end), end };
}

export function parseTsv(pasted: string): string[][] {
  const text = pasted.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  if (!text) return [];
  const rows: string[][] = [[]];
  let place = 0;
  while (place <= text.length) {
    const { value, end } = readQuoted(text, place) ?? readPlain(text, place);
    rows[rows.length - 1].push(value);
    if (text[end] === "\n") rows.push([]);
    place = end + 1;
  }
  return rows;
}

function writeCell(value: string): string {
  return /[\t\n"]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toTsv(rows: string[][]): string {
  return rows.map((cells) => cells.map(writeCell).join("\t")).join("\n");
}
