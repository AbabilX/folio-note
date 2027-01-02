export type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; text: string; genui?: boolean }
  | { type: "quote"; text: string }
  | { type: "rule" }
  | { type: "list"; ordered: boolean; items: { text: string; checked: boolean | null }[] }
  | { type: "table"; rows: string[][] };

export type Inline =
  | { type: "text" | "strong" | "em" | "code"; text: string }
  | { type: "link"; text: string; href: string };

type Group = "list" | "quote" | "table" | "paragraph";

const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const INLINE = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

function listBlock(lines: string[]): Block {
  const ordered = /^\s*\d/.test(lines[0]);
  const items = lines.map((line) => {
    const match = LIST_ITEM.exec(line)!;
    const box = match[2]?.trim();
    return { text: match[3], checked: box ? box.toLowerCase() === "[x]" : null };
  });
  return { type: "list", ordered, items };
}

function tableRows(lines: string[]): string[][] {
  return lines
    .filter((line) => !/^\s*\|?\s*:?-{2,}/.test(line))
    .map((line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
}

function takeWhile(lines: string[], start: number, keep: (line: string) => boolean): string[] {
  const taken: string[] = [];
  for (let index = start; index < lines.length && keep(lines[index]); index += 1) taken.push(lines[index]);
  return taken;
}

function groupFor(line: string): Group {
  if (LIST_ITEM.test(line)) return "list";
  if (line.trimStart().startsWith(">")) return "quote";
  if (line.trimStart().startsWith("|")) return "table";
  return "paragraph";
}

function blockFor(group: Group, lines: string[]): Block {
  if (group === "list") return listBlock(lines);
  if (group === "quote") return { type: "quote", text: lines.map((line) => line.replace(/^\s*>\s?/, "")).join("\n") };
  if (group === "table") return { type: "table", rows: tableRows(lines) };
  return { type: "paragraph", text: lines.join("\n") };
}

function isSpecial(line: string): boolean {
  return line.trimStart().startsWith("```") || /^#{1,6}\s/.test(line) || RULE.test(line);
}

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === "") {
      index += 1;
    } else if (line.trimStart().startsWith("```")) {
      const body = takeWhile(lines, index + 1, (next) => !next.trimStart().startsWith("```"));
      const genui = line.trim() === "```genui" && lines[index + body.length + 1]?.trim() === "```";
      blocks.push({ type: "code", text: body.join("\n"), ...(genui && { genui }) });
      index += body.length + 2;
    } else if (/^#{1,6}\s/.test(line)) {
      const hashes = line.match(/^#+/)![0].length;
      blocks.push({ type: "heading", level: hashes, text: line.slice(hashes).trim() });
      index += 1;
    } else if (RULE.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
    } else {
      const group = groupFor(line);
      const taken = takeWhile(lines, index, (next) => next.trim() !== "" && !isSpecial(next) && groupFor(next) === group);
      blocks.push(blockFor(group, taken));
      index += taken.length;
    }
  }
  return blocks;
}

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) parts.push({ type: "text", text: text.slice(last, match.index) });
    if (match[1] !== undefined) parts.push({ type: "strong", text: match[1] });
    else if (match[2] !== undefined || match[3] !== undefined) parts.push({ type: "em", text: match[2] ?? match[3] });
    else if (match[4] !== undefined) parts.push({ type: "code", text: match[4] });
    else parts.push({ type: "link", text: match[5], href: match[6] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: "text", text: text.slice(last) });
  return parts;
}
