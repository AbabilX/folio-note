import { describe, expect, test } from "bun:test";
import { EditorState, NodeSelection, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { hasControlCharacter } from "./control-char-guard";

const image = { type: "attachment", attrs: { id: "a1", name: "p.png", kind: "image", mime: "image/png", size: 1 } };

const pageEditor = headlessEditor(paragraph("before"), image, paragraph("after"));
const plugins = pageEditor.extensionManager.plugins;

function stateWithSelectedImage(): EditorState {
  const imagePos = pageEditor.state.doc.child(0).nodeSize;
  const { doc, schema } = pageEditor.state;
  return EditorState.create({ schema, doc, plugins, selection: NodeSelection.create(doc, imagePos) });
}

function fakeView(state: EditorState) {
  const dispatched: Transaction[] = [];
  const view = { state, dispatch: (tr: Transaction) => dispatched.push(tr), someProp: () => undefined } as unknown as EditorView;
  return { view, dispatched };
}

function typedTextRefused(state: EditorState, text: string) {
  const { view, dispatched } = fakeView(state);
  const { from, to } = state.selection;
  const handled = plugins.some((plugin) => plugin.props.handleTextInput?.call(plugin, view, from, to, text, () => state.tr));
  return { handled, dispatched };
}

describe("hasControlCharacter", () => {
  test("flags escape, null and delete", () => {
    expect(hasControlCharacter("\u001b")).toBe(true);
    expect(hasControlCharacter("a\u0000b")).toBe(true);
    expect(hasControlCharacter("\u007f")).toBe(true);
  });

  test("allows newline, tab and normal text", () => {
    expect(hasControlCharacter("hello\tworld\n")).toBe(false);
    expect(hasControlCharacter("বাংলা 😀")).toBe(false);
  });
});

describe("control characters never reach the page", () => {
  test("an escape character typed over a selected image is refused", () => {
    const { handled, dispatched } = typedTextRefused(stateWithSelectedImage(), "\u001b");
    expect(handled).toBe(true);
    expect(dispatched).toHaveLength(0);
  });

  test("the browser's beforeinput for an escape character is cancelled", () => {
    const state = stateWithSelectedImage();
    const { view } = fakeView(state);
    let cancelled = false;
    const event = { data: "\u001b", preventDefault: () => (cancelled = true) } as unknown as InputEvent;
    const handled = plugins.some((plugin) => plugin.props.handleDOMEvents?.beforeinput?.call(plugin, view, event));
    expect(handled).toBe(true);
    expect(cancelled).toBe(true);
  });

  test("the Escape key with an image selected changes nothing in the page", () => {
    const state = stateWithSelectedImage();
    const { view, dispatched } = fakeView(state);
    const event = { key: "Escape" } as KeyboardEvent;
    plugins.forEach((plugin) => plugin.props.handleKeyDown?.call(plugin, view, event));
    expect(dispatched.every((tr) => !tr.docChanged)).toBe(true);
  });

  test("normal typing is not blocked", () => {
    const state = EditorState.create({ schema: pageEditor.state.schema, doc: pageEditor.state.doc, plugins });
    expect(typedTextRefused(state, "a").handled).toBe(false);
  });
});
