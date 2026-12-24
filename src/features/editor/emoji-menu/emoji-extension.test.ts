import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { emojiPluginKey, emojiSuggestionPlugin } from "./emoji-extension";
import { useEmojiStore } from "./emoji-store";

const schema = getSchema([StarterKit]);
const fakeEditor = { isEditable: true, view: { composing: false } } as unknown as Editor;

function type(state: EditorState, text: string) {
  return state.apply(state.tr.insertText(text));
}

function typed(text: string) {
  const doc = schema.nodeFromJSON({ type: "doc", content: [{ type: "paragraph" }] });
  const state = EditorState.create({ doc, plugins: [emojiSuggestionPlugin(fakeEditor)] });
  return type(state.apply(state.tr.setSelection(TextSelection.create(doc, 1))), text);
}

const active = (state: EditorState) => Boolean(emojiPluginKey.getState(state)?.active);

describe("emoji suggestion", () => {
  test("opens after a colon and two letters", () => {
    expect(active(typed("hi :sm"))).toBe(true);
    expect(active(typed("hi :s"))).toBe(false);
    expect(active(typed("10:30"))).toBe(false);
    expect(active(typed("hi :qqzz"))).toBe(false);
  });

  test("stays closed for that word after Escape", () => {
    const state = typed("hi :sm");
    const closed = state.apply(state.tr.setMeta(emojiPluginKey, { exit: true }));
    const further = type(closed, "i");
    expect(active(further)).toBe(false);
    expect(emojiPluginKey.getState(further)?.dismissedRange?.from).toBe(4);
    expect(active(type(further, " :fi"))).toBe(true);
  });
});

describe("emoji menu keys", () => {
  test("Enter and Tab choose the selected emoji", () => {
    const chosen: string[] = [];
    const items = [{ emoji: "😀", name: "grin" }, { emoji: "😄", name: "smile" }];
    const store = useEmojiStore.getState();
    store.show(items, null, (item) => chosen.push(item.emoji), null);
    expect(useEmojiStore.getState().handleKey("ArrowDown")).toBe(true);
    useEmojiStore.getState().handleKey("Enter");
    useEmojiStore.getState().handleKey("Tab");
    expect(chosen).toEqual(["😄", "😄"]);
    useEmojiStore.getState().hide();
    expect(useEmojiStore.getState().handleKey("Enter")).toBe(false);
  });
});
