import type { JSONContent } from "@tiptap/react";
import { Paragraph, TextRun } from "docx";
import { inlineRuns } from "./inline-runs";
import { paragraphStyle } from "./paragraph-style";
import type { BlockContext, DocxBlock } from "./docx-types";

export const BULLET_LIST = "cairn-bullets";
export const ORDERED_LIST = "cairn-numbers";

interface ListKind {
  type: string;
  number: number;
}

function numbering(kind: ListKind, level: number) {
  if (kind.type === "bulletList") return { reference: BULLET_LIST, level };
  if (kind.type === "orderedList") return { reference: ORDERED_LIST, level, instance: kind.number };
  return undefined;
}

function checkbox(item: JSONContent): TextRun[] {
  if (item.type !== "taskItem") return [];
  return [new TextRun(item.attrs?.checked ? "☑ " : "☐ ")];
}

function itemBlocks(item: JSONContent, kind: ListKind, context: BlockContext): DocxBlock[] {
  const [first, ...rest] = item.content ?? [];
  const listNumbering = numbering(kind, context.level);
  const lead = new Paragraph({
    ...(listNumbering ? {} : paragraphStyle({ ...context, level: context.level + 1 })),
    numbering: listNumbering,
    children: [...checkbox(item), ...inlineRuns(first?.content)],
  });
  const inner = { ...context, level: context.level + 1 };
  return [lead, ...rest.flatMap((child) => context.renderBlock(child, inner))];
}

export function listBlocks(list: JSONContent, context: BlockContext): DocxBlock[] {
  const kind = { type: list.type ?? "", number: context.nextListNumber() };
  return (list.content ?? []).flatMap((item) => itemBlocks(item, kind, context));
}
