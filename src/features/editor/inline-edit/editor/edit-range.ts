import type { Editor, JSONContent } from "@tiptap/react";
import { cleanLeakedTags, runsSignature } from "./format-safety";

type MarkJson = NonNullable<JSONContent["marks"]>;

export interface EditRange {
  from: number;
  to: number;
  markdown: string;
  before: string;
  after: string;
  fenced: boolean;
  plain: boolean;
  marks: MarkJson;
}

const CONTEXT_CHARS = 1500;

function blockRange(editor: Editor): { from: number; to: number } | null {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).isTextblock) return { from: $from.before(depth), to: $from.after(depth) };
  }
  return null;
}

function spansSeveralBlocks(editor: Editor, from: number, to: number): boolean {
  const start = editor.state.doc.resolve(from);
  const end = editor.state.doc.resolve(to);
  return !(start.parent.isTextblock && start.sameParent(end));
}

function wholeTopBlocks(editor: Editor, from: number, to: number): { from: number; to: number } {
  const start = editor.state.doc.resolve(from);
  const end = editor.state.doc.resolve(to);
  const blockFrom = start.depth > 0 ? start.before(1) : from;
  const blockTo = end.depth > 0 ? end.after(1) : to;
  return { from: blockFrom, to: blockTo };
}

function pickRange(editor: Editor): { from: number; to: number; several: boolean } | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) {
    const block = blockRange(editor);
    return block ? { ...block, several: false } : null;
  }
  if (!spansSeveralBlocks(editor, from, to)) return { from, to, several: false };
  return { ...wholeTopBlocks(editor, from, to), several: true };
}

function rangeText(editor: Editor, from: number, to: number): string {
  return editor.state.doc.textBetween(from, to, "\n\n");
}

function sliceBlocks(editor: Editor, from: number, to: number): JSONContent[] {
  const content: JSONContent[] = editor.state.doc.slice(from, to).content.toJSON() ?? [];
  const inlineOnly = content.every((node) => editor.schema.nodes[node.type ?? ""]?.isInline);
  return inlineOnly ? [{ type: "paragraph", content }] : content;
}

function rangeMarkdown(editor: Editor, from: number, to: number, several: boolean): { markdown: string; plain: boolean } {
  const blocks = sliceBlocks(editor, from, to);
  const markdown = editor.markdown?.serialize({ type: "doc", content: blocks }).trim() ?? "";
  if (several && markdown) return { markdown, plain: false };
  if (!markdown) return { markdown: rangeText(editor, from, to), plain: true };
  const parsed = editor.markdown?.parse(markdown).content ?? [];
  const survives = runsSignature(parsed) === runsSignature(blocks);
  return survives ? { markdown, plain: false } : { markdown: rangeText(editor, from, to), plain: true };
}

function firstMarks(editor: Editor, from: number, to: number): MarkJson {
  let marks: MarkJson = [];
  let found = false;
  editor.state.doc.nodesBetween(from, to, (node) => {
    if (found || !node.isText) return;
    found = true;
    marks = node.marks.map((mark) => mark.toJSON() as MarkJson[number]).filter((mark) => mark.type !== "link");
  });
  return marks;
}

export function readEditRange(editor: Editor): EditRange | null {
  const range = pickRange(editor);
  if (!range) return null;
  const { markdown, plain } = rangeMarkdown(editor, range.from, range.to, range.several);
  if (!markdown.trim()) return null;
  const doc = editor.state.doc;
  return {
    from: range.from,
    to: range.to,
    markdown,
    plain,
    marks: plain ? firstMarks(editor, range.from, range.to) : [],
    before: doc.textBetween(Math.max(0, range.from - CONTEXT_CHARS * 2), range.from, "\n"),
    after: doc.textBetween(range.to, Math.min(doc.content.size, range.to + CONTEXT_CHARS * 2), "\n"),
    fenced: editor.isActive("codeBlock"),
  };
}

function isInsideOneTextblock(editor: Editor, from: number, to: number): boolean {
  const start = editor.state.doc.resolve(from);
  const end = editor.state.doc.resolve(to);
  return start.parent.isTextblock && start.sameParent(end);
}

function withMarks(nodes: JSONContent[], marks: MarkJson): JSONContent[] {
  if (marks.length === 0) return nodes;
  return nodes.map((node) => {
    if (node.type !== "text") return node;
    const own = node.marks ?? [];
    const extra = marks.filter((mark) => !own.some((item) => item.type === mark.type));
    return { ...node, marks: [...own, ...extra] };
  });
}

function contentFor(editor: Editor, from: number, to: number, markdown: string, marks: MarkJson): JSONContent[] | string {
  const parsed = editor.markdown?.parse(markdown);
  if (!parsed) return markdown;
  const blocks = cleanLeakedTags(parsed.content ?? []);
  if (blocks.length !== 1 || blocks[0].type !== "paragraph") return blocks;
  const inline = withMarks(blocks[0].content ?? [], marks);
  return isInsideOneTextblock(editor, from, to) ? inline : [{ ...blocks[0], content: inline }];
}

export function replaceWithMarkdown(editor: Editor, from: number, to: number, markdown: string, marks: MarkJson = []): boolean {
  return editor.chain().focus().insertContentAt({ from, to }, contentFor(editor, from, to, markdown, marks)).run();
}
