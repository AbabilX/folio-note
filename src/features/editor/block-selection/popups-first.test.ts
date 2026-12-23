import { describe, expect, test } from "bun:test";
import type { EditorView } from "@tiptap/pm/view";
import { pickedRange } from "./block-selection-plugin";
import { escapeBelongsToPopup } from "./escape-guard";
import { fakeView, liveState, paragraph } from "./sample-blocks";

const escape = { key: "Escape", code: "Escape", keyCode: 27, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false } as KeyboardEvent;

function typeThenEscape(text: string) {
  const state = liveState(paragraph());
  const view = fakeView(state);
  view.dispatch(state.tr.insertText(text, 1));
  const press = () => view.state.plugins.some((plugin) => plugin.props.handleKeyDown?.call(plugin, view as unknown as EditorView, escape));
  return { view, press };
}

describe("Escape closes what is open before it picks a block", () => {
  for (const [name, text] of [["slash", "/"], ["mention", "@"], ["wiki link", "[["]]) {
    test(`the ${name} menu`, () => {
      const { view, press } = typeThenEscape(text);
      expect(press()).toBe(true);
      expect(pickedRange(view.state)).toBeNull();
      expect(press()).toBe(true);
      expect(pickedRange(view.state)).not.toBeNull();
    });
  }

  test("an open menu or dialog on the page", () => {
    const before = (globalThis as { document?: unknown }).document;
    const view = fakeView(liveState(paragraph("a"))) as unknown as EditorView;
    Object.assign(globalThis, { document: { querySelector: (selector: string) => (selector.includes('[role="menu"]') ? {} : null) } });
    expect(escapeBelongsToPopup(view)).toBe(true);
    Object.assign(globalThis, { document: { querySelector: () => null } });
    expect(escapeBelongsToPopup(view)).toBe(false);
    Object.assign(globalThis, { document: before });
  });
});
