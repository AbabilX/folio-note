const MAX_ROWS = 500;
const MAX_COLUMNS = 50;

function splitRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [[]];
  let field = "";
  let quoted = false;
  let fieldStart = true;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && fieldStart) {
      quoted = true;
      fieldStart = false;
    } else if (char === delimiter || char === "\n") {
      rows[rows.length - 1].push(field);
      if (char === "\n") rows.push([]);
      field = "";
      fieldStart = true;
    } else {
      field += char;
      fieldStart = false;
    }
  }
  rows[rows.length - 1].push(field);
  return rows;
}

function hasLooseSpace(text: string): boolean {
  return text.split("\n").some((line) => /,\s/.test(line.replace(/"[^"]*"/g, "")));
}

function isTableShape(rows: string[][], sameWidth: boolean): boolean {
  if (rows.length < 2 || rows.length > MAX_ROWS) return false;
  const widths = rows.map((cells) => cells.length);
  if (Math.min(...widths) < 2 || Math.max(...widths) > MAX_COLUMNS) return false;
  return !sameWidth || widths.every((width) => width === widths[0]);
}

export function parseDelimitedTable(source: string): string[][] | null {
  const text = source.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  const delimiter = text.includes("\t") ? "\t" : text.includes(",") ? "," : null;
  if (!delimiter || (delimiter === "," && hasLooseSpace(text))) return null;
  const rows = splitRows(text, delimiter);
  if (!isTableShape(rows, delimiter === ",")) return null;
  const width = Math.max(...rows.map((cells) => cells.length));
  return rows.map((cells) => [...cells, ...Array<string>(width - cells.length).fill("")]);
}
