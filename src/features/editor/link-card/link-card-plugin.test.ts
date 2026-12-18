import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { linkCardPlugin } from "./link-card-plugin";

const schema = getSchema([StarterKit.configure({ link: { protocols: ["cairn"] } })]);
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
});
