import type { JSONContent } from "@tiptap/core";
import type { NamedCallout } from "./named-callout";

interface Lines {
  title: JSONContent[];
  body: JSONContent[];
}

const LINE_BREAK: JSONContent = { type: "text", text: "\n" };

function splitFirstLine(inline: JSONContent[]): Lines {
  for (const [index, part] of inline.entries()) {
    if (part.type === "hardBreak") return { title: inline.slice(0, index), body: inline.slice(index + 1) };
    const end = part.type === "text" ? (part.text ?? "").indexOf("\n") : -1;
    if (end === -1) continue;
    const before = { ...part, text: part.text!.slice(0, end) };
    const after = { ...part, text: part.text!.slice(end + 1) };
    return { title: [...inline.slice(0, index), before], body: [after, ...inline.slice(index + 1)] };
  }
  return { title: inline, body: [] };
}

function withoutMarker(title: JSONContent[], marker: string): JSONContent[] {
  const [first, ...others] = title;
  return [{ ...first, text: (first.text ?? "").slice(marker.length).trimStart() }, ...others];
}

function bold(part: JSONContent): JSONContent {
  if (part.type !== "text" || part.marks?.some((mark) => mark.type === "bold")) return part;
  return { ...part, marks: [...(part.marks ?? []), { type: "bold" }] };
}

const hasContent = (part: JSONContent) => part.type !== "text" || part.text !== "";

function toggleOf(named: NamedCallout, body: JSONContent[], rest: JSONContent[]): JSONContent[] {
  const summary = { type: "detailsSummary", content: [{ type: "text", text: named.title || named.defaultTitle }] };
  const blocks = body.length ? [{ type: "paragraph", content: body }, ...rest] : rest;
  return [{ type: "details", content: [summary, ...(blocks.length ? blocks : [{ type: "paragraph" }])] }];
}

export function namedCalloutBlocks(named: NamedCallout, blocks: JSONContent[]): JSONContent[] | null {
  const [first, ...rest] = blocks;
  const start = first?.content?.[0];
  if (first?.type !== "paragraph" || start?.type !== "text" || !start.text?.startsWith(named.marker)) return null;
  const lines = splitFirstLine(first.content!);
  const title = withoutMarker(lines.title, named.marker).filter(hasContent).map(bold);
  let body = lines.body.filter(hasContent);
  if (named.foldable) return toggleOf(named, body, rest);
  if (!body.length && rest[0]?.type === "paragraph") body = rest.shift()!.content ?? [];
  const inline = title.length && body.length ? [...title, LINE_BREAK, ...body] : [...title, ...body];
  const callout: JSONContent = { type: "callout", attrs: { icon: named.icon }, ...(inline.length ? { content: inline } : {}) };
  return rest.length ? [callout, { type: "blockquote", content: rest }] : [callout];
}
