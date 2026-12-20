import { describe, expect, test } from "bun:test";
import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { headlessEditor, putCursorIn, sampleTable } from "./headless-editor";

function pressThroughPlugins(editor: Editor, shiftKey: boolean) {
  const event = { key: "Tab", code: "Tab", keyCode: 9, shiftKey, altKey: false, ctrlKey: false, metaKey: false, preventDefault() {} } as unknown as KeyboardEvent;
  const view = { state: editor.state, dispatch: () => {}, composing: false } as unknown as EditorView;
  return editor.extensionManager.plugins.some((plugin) => plugin.props.handleKeyDown?.call(plugin, view, event));
}

describe("Tab through the real editor key handling", () => {
  test("lands at the end of the next cell instead of selecting its text", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(pressThroughPlugins(editor, false)).toBe(true);
    expect(editor.state.selection.empty).toBe(true);
    expect(editor.state.selection.$from.parent.textContent).toBe("b");
  });

  test("Shift+Tab does the same backwards", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "b");
    expect(pressThroughPlugins(editor, true)).toBe(true);
    expect(editor.state.selection.empty).toBe(true);
    expect(editor.state.selection.$from.parentOffset).toBe(1);
  });
});
