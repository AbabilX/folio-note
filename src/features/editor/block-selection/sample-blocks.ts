import type { JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { EditorState, type Transaction } from "@tiptap/pm/state";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { blockPosAt } from "./block-tree";

export { headlessEditor, paragraph, sampleTable, selectCells } from "../table/headless-editor";

const text = (value: string) => (value ? { content: [{ type: "text", text: value }] } : {});

const item = (type: string, first: string, children: JSONContent[]): JSONContent => ({ type, content: [paragraph(first), ...children] });

type ItemLike = string | [string, ...JSONContent[]];

const items = (type: string, entries: ItemLike[]) =>
  entries.map((entry) => (typeof entry === "string" ? item(type, entry, []) : item(type, entry[0], entry.slice(1) as JSONContent[])));

export const heading = (value: string, level = 1): JSONContent => ({ type: "heading", attrs: { level }, ...text(value) });
export const callout = (value: string): JSONContent => ({ type: "callout", ...text(value) });
export const code = (value: string): JSONContent => ({ type: "codeBlock", attrs: { language: null }, ...text(value) });
export const bullets = (...entries: ItemLike[]): JSONContent => ({ type: "bulletList", content: items("listItem", entries) });
export const numbers = (...entries: ItemLike[]): JSONContent => ({ type: "orderedList", attrs: { start: 1 }, content: items("listItem", entries) });
export const todos = (...entries: ItemLike[]): JSONContent => ({ type: "taskList", content: items("taskItem", entries) });
export const quote = (...lines: string[]): JSONContent => ({ type: "blockquote", content: lines.map((line) => paragraph(line)) });
export const toggle = (title: string, ...body: JSONContent[]): JSONContent => ({ type: "details", content: [{ type: "detailsSummary", ...text(title) }, ...body] });
export const columns = (...sides: JSONContent[][]): JSONContent => ({ type: "columns", content: sides.map((content) => ({ type: "column", content })) });
export const divider: JSONContent = { type: "horizontalRule" };
export const image = (name: string): JSONContent => ({ type: "attachment", attrs: { id: name, name, kind: "image", mime: "image/png", size: 1 } });

const LIST_MARKS: Record<string, string> = { bulletList: "-", orderedList: "1", taskList: "x" };

function drawItem(node: ProseMirrorNode): string {
  const [first, ...rest] = node.children.map(draw);
  const tick = node.attrs.checked ? "✓" : "";
  return rest.length ? `${tick}${first}{${rest.join(" ")}}` : `${tick}${first}`;
}

export function draw(node: ProseMirrorNode): string {
  const inside = (between = " ") => node.children.map(draw).join(between);
  const name = node.type.name;
  if (name === "doc") return inside();
  if (name === "paragraph") return node.textContent || "_";
  if (name === "heading") return `#${node.textContent}`;
  if (name === "callout") return `!${node.textContent}`;
  if (name === "codeBlock") return `\`${node.textContent}\``;
  if (name === "horizontalRule") return "---";
  if (name === "attachment") return `image:${node.attrs.name}`;
  if (name === "table") return `table(${node.textContent})`;
  if (name === "blockquote") return `>(${inside()})`;
  if (name === "details") return `T:${node.child(0).textContent}{${node.children.slice(1).map(draw).join(" ")}}`;
  if (name === "columns") return `C{${node.children.map((column) => column.children.map(draw).join(" ")).join("|")}}`;
  if (name === "listItem" || name === "taskItem") return drawItem(node);
  if (LIST_MARKS[name]) return `${LIST_MARKS[name]}[${inside(", ")}]`;
  return name;
}

export function docOf(...blocks: JSONContent[]): ProseMirrorNode {
  return headlessEditor(...blocks).state.doc;
}

export function liveState(...blocks: JSONContent[]): EditorState {
  const editor = headlessEditor(...blocks);
  return EditorState.create({ doc: editor.state.doc, plugins: editor.extensionManager.plugins });
}

export function fakeView(state: EditorState) {
  const view = {
    state,
    composing: false,
    editable: true,
    nodeDOM: () => null,
    dispatch(tr: Transaction) {
      view.state = view.state.apply(tr);
    },
  };
  return view;
}

export function textStart(doc: ProseMirrorNode, wanted: string): number {
  let found = -1;
  doc.descendants((node, pos) => {
    if (found < 0 && node.isText && node.text === wanted) found = pos;
  });
  if (found < 0) throw new Error(`no text ${wanted}`);
  return found;
}

export function posOf(doc: ProseMirrorNode, wanted: string): number {
  const pos = blockPosAt(doc, textStart(doc, wanted));
  if (pos === null) throw new Error(`no block ${wanted}`);
  return pos;
}

export function pickOf(doc: ProseMirrorNode, anchor: string, head = anchor) {
  return { anchor: posOf(doc, anchor), head: posOf(doc, head) };
}
