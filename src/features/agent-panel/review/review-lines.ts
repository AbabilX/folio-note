import type { JSONContent } from "@tiptap/react";
import { blockText } from "./review-diff";

function rowLine(row: JSONContent): string {
  const cells = (row.content ?? []).map((cell) => blockText(cell).replace(/\n/g, " ").trim());
  return `| ${cells.join(" | ")} |`;
}

export function blockLines(block: JSONContent): string[] {
  if (block.type === "table") return (block.content ?? []).map(rowLine);
  return blockText(block).split("\n");
}

function withoutShared(lines: string[], others: string[]): string[] {
  const left = [...others];
  return lines.filter((line) => {
    const index = left.indexOf(line);
    if (index === -1) return true;
    left.splice(index, 1);
    return false;
  });
}

export function hunkLines(before: JSONContent[], after: JSONContent[]): { removed: string[]; added: string[] } {
  const removed = before.flatMap(blockLines);
  const added = after.flatMap(blockLines);
  const tablesOnly = [...before, ...after].every((block) => block.type === "table");
  if (!tablesOnly || before.length === 0 || after.length === 0) return { removed, added };
  return { removed: withoutShared(removed, added), added: withoutShared(added, removed) };
}
