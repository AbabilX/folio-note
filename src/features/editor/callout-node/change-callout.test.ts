import { beforeEach, describe, expect, test } from "bun:test";
import { headlessEditor, putCursorIn } from "../table/headless-editor";
import { useCalloutMenuStore } from "./callout-menu-store";
import { calloutAtCursor, openCalloutMenu, setCalloutIcon } from "./change-callout";

const rect = {} as DOMRect;
const element = { getBoundingClientRect: () => rect };

function sample() {
  return headlessEditor({ type: "callout", content: [{ type: "text", text: "note" }] }, { type: "paragraph" });
}

beforeEach(() => useCalloutMenuStore.getState().close());

describe("changing a callout look", () => {
  test("sets the picked icon on that callout", () => {
    const editor = sample();
    setCalloutIcon(editor.view, 0, "🔥");
    expect(editor.getJSON().content![0].attrs).toEqual({ icon: "🔥" });
  });

  test("does nothing when the block there is no callout any more", () => {
    const editor = headlessEditor({ type: "paragraph" });
    setCalloutIcon(editor.view, 0, "🔥");
    expect(editor.getJSON().content![0].type).toBe("paragraph");
  });

  test("a locked page neither changes nor opens the picker", () => {
    const editor = sample();
    const view = { state: editor.state, editable: false, dispatch: () => expect.unreachable() };
    setCalloutIcon(view as never, 0, "🔥");
    openCalloutMenu(view as never, 0, element);
    expect(useCalloutMenuStore.getState().open).toBeNull();
  });

  test("opens the picker for an editable page", () => {
    const editor = sample();
    const view = { state: editor.state, editable: true };
    openCalloutMenu(view as never, 0, element);
    expect(useCalloutMenuStore.getState().open).toMatchObject({ position: 0, rect, icon: "💡" });
  });

  test("finds the callout around the cursor", () => {
    const editor = sample();
    putCursorIn(editor, "note");
    expect(calloutAtCursor(editor.state)).toBe(0);
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    expect(calloutAtCursor(editor.state)).toBeNull();
  });
});
