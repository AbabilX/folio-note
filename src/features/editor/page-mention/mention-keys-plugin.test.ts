import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { keyTransaction, textInputTransaction } from "./mention-keys-plugin";
import { mentionViewPlugin } from "./mention-view-plugin";

const schema = getSchema([StarterKit.configure({ link: { protocols: ["folio"], autolink: true } })]);
const MENTION_FROM = 5;
const MENTION_TO = 9;

function stateWithCursor(position: number) {
  const doc = schema.nodeFromJSON({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "See " },
          { type: "text", text: "Plan", marks: [{ type: "link", attrs: { href: "folio://page/5" } }] },
          { type: "text", text: " ok" },
        ],
      },
    ],
  });
  const state = EditorState.create({ doc, plugins: [mentionViewPlugin()] });
  return state.apply(state.tr.setSelection(TextSelection.create(doc, position)));
}

describe("mention keys", () => {
  test("Backspace right after a mention removes the whole mention", () => {
    const next = keyTransaction(stateWithCursor(MENTION_TO), "Backspace");
    expect(next?.doc.textContent).toBe("See  ok");
  });

  test("Delete right before a mention removes the whole mention", () => {
    const next = keyTransaction(stateWithCursor(MENTION_FROM), "Delete");
    expect(next?.doc.textContent).toBe("See  ok");
  });

  test("arrow keys jump over the mention in one step", () => {
    expect(keyTransaction(stateWithCursor(MENTION_TO), "ArrowLeft")?.selection.from).toBe(MENTION_FROM);
    expect(keyTransaction(stateWithCursor(MENTION_FROM), "ArrowRight")?.selection.from).toBe(MENTION_TO);
  });

  test("keys away from a mention are left to the editor", () => {
    expect(keyTransaction(stateWithCursor(2), "Backspace")).toBeNull();
    expect(keyTransaction(stateWithCursor(MENTION_TO), "Enter")).toBeNull();
  });

  test("typing right after a mention does not grow the link", () => {
    const next = textInputTransaction(stateWithCursor(MENTION_TO), MENTION_TO, MENTION_TO, "x");
    expect(next?.doc.textContent).toBe("See Planx ok");
    const typed = next?.doc.nodeAt(MENTION_TO);
    expect(typed?.text).toBe("x ok");
    expect(typed?.marks.some((mark) => mark.type.name === "link")).toBe(false);
    expect(next?.selection.from).toBe(MENTION_TO + 1);
  });

  test("typing inside a hidden mention lands after it", () => {
    const next = textInputTransaction(stateWithCursor(7), 7, 7, "x");
    expect(next?.doc.textContent).toBe("See Planx ok");
  });

  test("typing elsewhere is left to the editor", () => {
    expect(textInputTransaction(stateWithCursor(2), 2, 2, "x")).toBeNull();
  });
});
