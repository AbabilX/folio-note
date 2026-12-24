import type { JSONContent } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import { headlessEditor } from "../table/headless-editor";
import { databaseBlockPlugin } from "./database-block-plugin";

export function databaseLine(href = "folio://database/4", text = "Trips"): JSONContent {
  return { type: "paragraph", content: [{ type: "text", text, marks: [{ type: "link", attrs: { href } }] }] };
}

export function databaseState(...blocks: JSONContent[]): EditorState {
  return EditorState.create({ doc: headlessEditor(...blocks).state.doc, plugins: [databaseBlockPlugin({})] });
}
