export type DiffKind = "same" | "removed" | "added";

export interface DiffPart {
  kind: DiffKind;
  text: string;
}

const MAX_CELLS = 2_000_000;
const TOKEN = /\s+|[^\s]+/g;

function tokens(text: string): string[] {
  return text.match(TOKEN) ?? [];
}

function lcsTable(before: string[], after: string[]): Uint32Array {
  const width = after.length + 1;
  const table = new Uint32Array((before.length + 1) * width);
  for (let row = before.length - 1; row >= 0; row -= 1) {
    for (let col = after.length - 1; col >= 0; col -= 1) {
      const here = row * width + col;
      table[here] = before[row] === after[col] ? table[here + width + 1] + 1 : Math.max(table[here + width], table[here + 1]);
    }
  }
  return table;
}

function rawDiff(before: string[], after: string[]): DiffPart[] {
  const table = lcsTable(before, after);
  const width = after.length + 1;
  const parts: DiffPart[] = [];
  let row = 0;
  let col = 0;
  while (row < before.length || col < after.length) {
    if (row < before.length && col < after.length && before[row] === after[col]) {
      parts.push({ kind: "same", text: before[row] });
      row += 1;
      col += 1;
    } else if (col < after.length && (row === before.length || table[row * width + col + 1] >= table[(row + 1) * width + col])) {
      parts.push({ kind: "added", text: after[col] });
      col += 1;
    } else {
      parts.push({ kind: "removed", text: before[row] });
      row += 1;
    }
  }
  return parts;
}

function isGap(parts: DiffPart[], index: number): boolean {
  const part = parts[index];
  if (part.kind !== "same" || part.text.trim()) return false;
  return index > 0 && index < parts.length - 1 && parts[index - 1].kind !== "same" && parts[index + 1].kind !== "same";
}

function tidy(parts: DiffPart[]): DiffPart[] {
  const result: DiffPart[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) result.push({ kind: "removed", text: removed });
    if (added) result.push({ kind: "added", text: added });
    removed = "";
    added = "";
  };
  parts.forEach((part, index) => {
    const gap = isGap(parts, index);
    if (part.kind === "removed" || gap) removed += part.text;
    if (part.kind === "added" || gap) added += part.text;
    if (part.kind !== "same" || gap) return;
    flush();
    const last = result[result.length - 1];
    if (last?.kind === "same") last.text += part.text;
    else result.push({ ...part });
  });
  flush();
  return result;
}

export function diffWords(before: string, after: string): DiffPart[] {
  if (before === after) return before ? [{ kind: "same", text: before }] : [];
  const left = tokens(before);
  const right = tokens(after);
  if ((left.length + 1) * (right.length + 1) > MAX_CELLS) {
    return tidy([{ kind: "removed", text: before }, { kind: "added", text: after }].filter((part) => part.text) as DiffPart[]);
  }
  return tidy(rawDiff(left, right));
}

export function diffStats(parts: DiffPart[]): { added: number; removed: number } {
  const count = (kind: DiffKind) => parts.filter((part) => part.kind === kind).reduce((sum, part) => sum + tokens(part.text.trim()).filter((token) => token.trim()).length, 0);
  return { added: count("added"), removed: count("removed") };
}
