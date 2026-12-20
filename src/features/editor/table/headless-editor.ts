import { Editor, type JSONContent } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { buildExtensions } from "../editor-extensions";

export const paragraph = (text?: string): JSONContent => (text ? { type: "paragraph", content: [{ type: "text", text }] } : { type: "paragraph" });

export const cell = (text?: string, type: "tableCell" | "tableHeader" = "tableCell"): JSONContent => ({ type, content: [paragraph(text)] });

export const row = (...cells: JSONContent[]): JSONContent => ({ type: "tableRow", content: cells });

export const table = (...rows: JSONContent[]): JSONContent => ({ type: "table", content: rows });

export const sampleTable = () => table(row(cell("h1", "tableHeader"), cell("h2", "tableHeader")), row(cell("a"), cell("b")), row(cell("c"), cell("d")));

export function headlessEditor(...blocks: JSONContent[]) {
  return new Editor({ element: null as unknown as HTMLElement, extensions: buildExtensions(() => {}), content: { type: "doc", content: blocks } });
}

export function putCursorIn(editor: Editor, text: string) {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found < 0 && node.isText && node.text === text) found = pos;
  });
  editor.commands.setTextSelection(found);
}

export function rowTexts(editor: Editor): string[][] {
  let found: ProseMirrorNode | null = null;
  editor.state.doc.forEach((node) => {
    if (!found && node.type.name === "table") found = node;
  });
  const rows: string[][] = [];
  (found as ProseMirrorNode | null)?.forEach((tableRow) => rows.push(tableRow.children.map((tableCell) => tableCell.textContent)));
  return rows;
}

export function blockTypes(editor: Editor): string[] {
  const names: string[] = [];
  editor.state.doc.forEach((node) => names.push(node.type.name));
  return names;
}
