import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockTypes, headlessEditor, putCursorIn } from "../table/headless-editor";
import { leaveCalloutAtEnd, turnCalloutIntoText } from "./callout-keys";

const callout = (text?: string): JSONContent => ({ type: "callout", attrs: { icon: "✅" }, content: text ? [{ type: "text", text }] : [] });

function cursorAt(text: string, offset: number) {
  const editor = headlessEditor(callout(text));
  putCursorIn(editor, text);
  editor.commands.setTextSelection(editor.state.selection.from + offset);
  return editor;
}

describe("Enter in a callout", () => {
  test("at the end goes to a new line below it", () => {
    const editor = cursorAt("ab", 2);
    expect(leaveCalloutAtEnd(editor)).toBe(true);
    expect(blockTypes(editor)).toEqual(["callout", "paragraph"]);
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
  });

  test("in the middle or outside a callout is left to the editor", () => {
    expect(leaveCalloutAtEnd(cursorAt("ab", 1))).toBe(false);
    expect(leaveCalloutAtEnd(headlessEditor({ type: "paragraph" }))).toBe(false);
  });
});

describe("Backspace in a callout", () => {
  test("at the start turns it into text", () => {
    const editor = cursorAt("ab", 0);
    expect(turnCalloutIntoText(editor)).toBe(true);
    expect(blockTypes(editor)).toEqual(["paragraph"]);
    expect(editor.state.doc.textContent).toBe("ab");
  });

  test("elsewhere is left to the editor", () => {
    expect(turnCalloutIntoText(cursorAt("ab", 1))).toBe(false);
  });
});
