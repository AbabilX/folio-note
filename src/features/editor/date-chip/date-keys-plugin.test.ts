import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { history, undo } from "@tiptap/pm/history";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { dateKeyTransaction, dateTextInputTransaction } from "./date-keys-plugin";
import { dateViewPlugin } from "./date-view-plugin";

const FROM = 5;
const TO = 16;
const schema = getSchema([StarterKit]);

function stateAt(position: number) {
  const doc = schema.nodeFromJSON({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "See @2026-12-30 ok" }] }] });
  const state = EditorState.create({ doc, plugins: [history(), dateViewPlugin(() => {})] });
  return state.apply(state.tr.setSelection(TextSelection.create(doc, position)));
}

describe("date chip keys", () => {
  test("Backspace and Delete remove the whole date", () => {
    expect(dateKeyTransaction(stateAt(TO), "Backspace")?.doc.textContent).toBe("See  ok");
    expect(dateKeyTransaction(stateAt(FROM), "Delete")?.doc.textContent).toBe("See  ok");
  });

  test("one arrow press jumps over the date", () => {
    expect(dateKeyTransaction(stateAt(TO), "ArrowLeft")?.selection.from).toBe(FROM);
    expect(dateKeyTransaction(stateAt(FROM), "ArrowRight")?.selection.from).toBe(TO);
  });

  test("keys away from a date are left to the editor", () => {
    expect(dateKeyTransaction(stateAt(2), "Backspace")).toBeNull();
    expect(dateKeyTransaction(stateAt(TO), "Enter")).toBeNull();
  });

  test("undo brings a removed date back", () => {
    const state = stateAt(TO);
    let next = state.apply(dateKeyTransaction(state, "Backspace")!);
    undo(next, (transaction) => (next = next.apply(transaction)));
    expect(next.doc.textContent).toBe("See @2026-12-30 ok");
  });

  test("a word typed against the chip gets a space so the date stays", () => {
    expect(dateTextInputTransaction(stateAt(TO), TO, TO, "x")?.doc.textContent).toBe("See @2026-12-30 x ok");
    expect(dateTextInputTransaction(stateAt(TO), TO, TO, ".")).toBeNull();
    expect(dateTextInputTransaction(stateAt(2), 2, 2, "x")).toBeNull();
  });
});
