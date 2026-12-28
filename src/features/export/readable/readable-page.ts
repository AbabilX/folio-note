import type { JSONContent } from "@tiptap/react";
import { databaseLinkOf } from "../../editor/database-block/database-href";
import { isTocMarkerText } from "../../editor/toc-block/toc-marker";
import { withReadableDates } from "./readable-date";

export interface ReadableDatabase {
  title: string;
  table: JSONContent;
}

const KEPT_MARKS = ["code", "link"];

const textOf = (block: JSONContent): string => block.text ?? (block.content ?? []).map(textOf).join("");

export function databaseIdOf(block: JSONContent): number | null {
  const [only, ...others] = block.content ?? [];
  if (block.type !== "paragraph" || !only || others.length > 0) return null;
  const href = only.marks?.find((mark) => mark.type === "link")?.attrs?.href;
  return typeof href === "string" ? (databaseLinkOf(href)?.databaseId ?? null) : null;
}

export function databaseIdsIn(page: JSONContent): number[] {
  const ids = (page.content ?? []).map(databaseIdOf).filter((id) => id !== null);
  return [...new Set(ids)];
}

function withDates(block: JSONContent): JSONContent {
  if (block.type === "codeBlock") return block;
  if (block.text !== undefined) {
    const isKept = block.marks?.some((mark) => KEPT_MARKS.includes(mark.type));
    return isKept ? block : { ...block, text: withReadableDates(block.text) };
  }
  return block.content ? { ...block, content: block.content.map(withDates) } : block;
}

function contentsList(page: JSONContent): JSONContent[] {
  const headings = (page.content ?? []).filter((block) => block.type === "heading" && textOf(block).trim());
  if (headings.length === 0) return [];
  const items = headings.map((heading) => ({ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: textOf(heading) }] }] }));
  return [{ type: "bulletList", content: items }];
}

export function readablePage(page: JSONContent, databases: Map<number, ReadableDatabase>): JSONContent {
  const content = (page.content ?? []).flatMap((block) => {
    if (block.type === "paragraph" && isTocMarkerText(textOf(block))) return contentsList(page);
    const database = databases.get(databaseIdOf(block) ?? -1);
    if (!database) return [withDates(block)];
    return [{ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: database.title }] }, database.table];
  });
  return { ...page, content };
}
