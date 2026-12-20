import type { Editor, JSONContent } from "@tiptap/react";

export interface EditRange {
  from: number;
  to: number;
  markdown: string;
  before: string;
  after: string;
  fenced: boolean;
}

const CONTEXT_CHARS = 1500;

function blockRange(editor: Editor): { from: number; to: number } | null {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).isTextblock) return { from: $from.before(depth), to: $from.after(depth) };
  }
  return null;
}

function pickRange(editor: Editor): { from: number; to: number } | null {
  const { from, to, empty } = editor.state.selection;
  if (!empty) return { from, to };
  return blockRange(editor);
}

function rangeMarkdown(editor: Editor, from: number, to: number): string {
  const slice = editor.state.doc.slice(from, to);
  const doc = { type: "doc", content: slice.content.toJSON() ?? [] };
  const markdown = editor.markdown?.serialize(doc) ?? "";
  return markdown.trim() || editor.state.doc.textBetween(from, to, "\n");
}

export function readEditRange(editor: Editor): EditRange | null {
  const range = pickRange(editor);
  if (!range) return null;
  const markdown = rangeMarkdown(editor, range.from, range.to);
  if (!markdown.trim()) return null;
  const doc = editor.state.doc;
  return {
    ...range,
    markdown,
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

function contentFor(editor: Editor, from: number, to: number, markdown: string): JSONContent[] | string {
  const parsed = editor.markdown?.parse(markdown);
  const blocks = parsed?.content ?? [];
  if (!parsed) return markdown;
  const single = blocks.length === 1 && blocks[0].type === "paragraph";
  if (single && isInsideOneTextblock(editor, from, to)) return blocks[0].content ?? [];
  return blocks;
}

export function replaceWithMarkdown(editor: Editor, from: number, to: number, markdown: string): boolean {
  return editor.chain().focus().insertContentAt({ from, to }, contentFor(editor, from, to, markdown)).run();
}
