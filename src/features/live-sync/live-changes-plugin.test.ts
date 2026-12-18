import { describe, expect, test } from "bun:test";
import { Schema } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { liveChangesPlugin, markLiveChanges, clearLiveChanges, liveChangeClasses } from "./live-changes-plugin";

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "text*", toDOM: () => ["p", 0] },
    text: {},
  },
});

function stateWith(...texts: string[]) {
  const doc = schema.node("doc", null, texts.map((text) => schema.node("paragraph", null, text ? [schema.text(text)] : [])));
  return EditorState.create({ doc, plugins: [liveChangesPlugin()] });
}

function blockStart(state: EditorState, index: number): number {
  let position = 0;
  for (let i = 0; i < index; i++) position += state.doc.child(i).nodeSize;
  return position;
}

describe("live changes plugin", () => {
  test("marks changed blocks and deleted spots", () => {
    const state = stateWith("a", "b", "c");
    const next = state.apply(markLiveChanges(state.tr, { changed: [0, 2], removedAt: [1] }));
    expect(liveChangeClasses(next)).toEqual(["live-changed", "live-removed", "live-changed"]);
  });

  test("marking keeps the doc, selection and history untouched", () => {
    const state = stateWith("a", "b");
    const tr = markLiveChanges(state.tr, { changed: [1], removedAt: [] });
    expect(tr.docChanged).toBe(false);
    expect(tr.selectionSet).toBe(false);
    expect(tr.getMeta("addToHistory")).toBe(false);
  });

  test("typing in a marked block removes only that mark", () => {
    const state = stateWith("a", "b");
    const marked = state.apply(markLiveChanges(state.tr, { changed: [0, 1], removedAt: [] }));
    const typed = marked.apply(marked.tr.insertText("x", blockStart(marked, 1) + 1));
    expect(liveChangeClasses(typed)).toEqual(["live-changed"]);
  });

  test("clearing removes every mark", () => {
    const state = stateWith("a", "b");
    const marked = state.apply(markLiveChanges(state.tr, { changed: [0], removedAt: [2] }));
    expect(liveChangeClasses(marked.apply(clearLiveChanges(marked.tr)))).toEqual([]);
  });

  test("indexes past the end are ignored", () => {
    const state = stateWith("a");
    const next = state.apply(markLiveChanges(state.tr, { changed: [5], removedAt: [9] }));
    expect(liveChangeClasses(next)).toEqual([]);
  });
});
