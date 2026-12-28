import { expect, test } from "bun:test";
import { Editor } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { buildViewerExtensions } from "./viewer-extensions";

test("a click never moves the selection into the text, so a link card stays a card", () => {
  const content = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "hello" }] }] };
  const editor = new Editor({ element: null, extensions: buildViewerExtensions(null), content });
  const state = EditorState.create({ doc: editor.state.doc, plugins: editor.extensionManager.plugins });
  const after = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 3)));
  expect(after.selection.eq(state.selection)).toBe(true);
});
