import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { holdCards, linkCardPlugin } from "./link-card-plugin";

const schema = getSchema([StarterKit.configure({ link: { protocols: ["folio"] } })]);
const LINK_PARAGRAPH_START = 7;

function stateWithCursor(position: number) {
  const doc = schema.nodeFromJSON({
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Intro" }] },
      {
        type: "paragraph",
        content: [{ type: "text", text: "Docs", marks: [{ type: "link", attrs: { href: "https://example.com" } }] }],
      },
    ],
  });
  const plugin = linkCardPlugin();
  const state = EditorState.create({ doc, plugins: [plugin] });
  const moved = state.apply(state.tr.setSelection(TextSelection.create(doc, position)));
  return { state: moved, plugin };
}

function cardWidgetCount(position: number): number {
  const { state, plugin } = stateWithCursor(position);
  return cardsShown(plugin, state);
}

function moveCursor(state: EditorState, position: number): EditorState {
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, position)));
}

function cardsShown(plugin: ReturnType<typeof linkCardPlugin>, state: EditorState): number {
  const decorations = plugin.props.decorations?.call(plugin, state);
  const found = decorations && "find" in decorations ? decorations.find() : [];
  return found.filter((decoration) => decoration.spec.key?.startsWith("link-card:")).length;
}

describe("link card plugin", () => {
  test("shows the card while the cursor is elsewhere", () => {
    expect(cardWidgetCount(2)).toBe(1);
  });

  test("shows the raw link while the cursor is in that paragraph", () => {
    expect(cardWidgetCount(LINK_PARAGRAPH_START + 2)).toBe(0);
  });

  test("a card opened as text stays text until the mouse button is let go, so the link under the pointer does not move", () => {
    const { state, plugin } = stateWithCursor(LINK_PARAGRAPH_START + 2);
    const pressed = moveCursor(state.apply(holdCards(state, true)), 2);
    expect(cardsShown(plugin, pressed)).toBe(0);
    expect(cardsShown(plugin, pressed.apply(holdCards(pressed, false)))).toBe(1);
  });

  test("a card stays a card while the mouse button is down in its line", () => {
    const { state, plugin } = stateWithCursor(2);
    const pressed = moveCursor(state.apply(holdCards(state, true)), LINK_PARAGRAPH_START + 2);
    expect(cardsShown(plugin, pressed)).toBe(1);
    expect(cardsShown(plugin, pressed.apply(holdCards(pressed, false)))).toBe(0);
  });

  test("text written above by an agent during the press keeps the held card as it was", () => {
    const { state, plugin } = stateWithCursor(LINK_PARAGRAPH_START + 2);
    const pressed = moveCursor(state.apply(holdCards(state, true)), 2);
    expect(cardsShown(plugin, pressed.apply(pressed.tr.insertText("A longer ", 1)))).toBe(0);
  });
});
