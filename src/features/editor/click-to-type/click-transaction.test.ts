import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import { buildExtensions } from "../editor-extensions";
import { clickTransaction } from "./click-transaction";

const schema = getSchema(buildExtensions(() => {}));
const image = { type: "attachment", attrs: { id: "a1", name: "p.png", kind: "image", mime: "image/png", size: 1 } };
const code = { type: "codeBlock", attrs: { language: "mermaid" }, content: [{ type: "text", text: "graph TD" }] };
const empty = { type: "paragraph" };

function stateWith(...blocks: object[]) {
  return EditorState.create({ schema, doc: schema.nodeFromJSON({ type: "doc", content: blocks }) });
}

function blockNames(state: EditorState) {
  const names: string[] = [];
  state.doc.forEach((node) => names.push(node.type.name));
  return names;
}

describe("clickTransaction", () => {
  test("adds a paragraph after a last code block and puts the cursor in it", () => {
    const after = stateWith(code).apply(clickTransaction(stateWith(code), { action: "insert", index: 1 })!);
    expect(blockNames(after)).toEqual(["codeBlock", "paragraph"]);
    expect(after.selection.$from.parent.type.name).toBe("paragraph");
  });

  test("adds a paragraph between an image and a code block", () => {
    const state = stateWith(image, code);
    const after = state.apply(clickTransaction(state, { action: "insert", index: 1 })!);
    expect(blockNames(after)).toEqual(["attachment", "paragraph", "codeBlock"]);
    expect(after.selection.from).toBe(2);
  });

  test("focusing an empty paragraph changes nothing in the page", () => {
    const state = stateWith(image, empty);
    const tr = clickTransaction(state, { action: "focus", index: 1 })!;
    expect(tr.docChanged).toBe(false);
    expect(state.apply(tr).selection.$from.parent.type.name).toBe("paragraph");
  });

  test("no decision makes no transaction", () => {
    expect(clickTransaction(stateWith(code), { action: "none" })).toBeNull();
  });
});
