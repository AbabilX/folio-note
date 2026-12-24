import { expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { EditorState } from "@tiptap/pm/state";
import { withoutLeftoverSlash } from "./leftover-slash";

const schema = getSchema([StarterKit]);
const stateWith = (text: string) => EditorState.create({ schema, doc: schema.node("doc", null, [schema.node("paragraph", null, [schema.text(text)])]) });

test("closing the menu the plus button opened takes its slash away", () => {
  const tr = withoutLeftoverSlash(stateWith("/"), { from: 1, to: 2 }, true);
  expect(tr?.doc.textContent).toBe("");
});

test("a slash the person typed stays", () => {
  expect(withoutLeftoverSlash(stateWith("/"), { from: 1, to: 2 }, false)).toBeNull();
});

test("text typed after the slash stays", () => {
  expect(withoutLeftoverSlash(stateWith("/head"), { from: 1, to: 6 }, true)).toBeNull();
});
