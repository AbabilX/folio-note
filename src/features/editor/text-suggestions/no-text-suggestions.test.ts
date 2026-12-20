import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { TEXT_SUGGESTIONS_OFF } from "./no-text-suggestions";

function editorAttributes() {
  const editor = headlessEditor(paragraph("E = mc"));
  const merged: Record<string, string> = {};
  for (const plugin of editor.extensionManager.plugins) {
    const attributes = plugin.props.attributes;
    const value = typeof attributes === "function" ? attributes.call(plugin, editor.state) : attributes;
    Object.assign(merged, value ?? {});
  }
  return merged;
}

describe("macOS text suggestions in the editor", () => {
  test("the page editor opts out of writing suggestions and Math Results", () => {
    expect(editorAttributes()).toMatchObject({ writingsuggestions: "false", autocorrect: "off" });
  });

  test("the shared attribute list is what math fields use too", () => {
    expect(TEXT_SUGGESTIONS_OFF).toEqual({ writingsuggestions: "false", autocorrect: "off" });
  });
});
