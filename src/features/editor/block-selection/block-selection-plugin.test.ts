import { describe, expect, test } from "bun:test";
import { redo, undo } from "@tiptap/pm/history";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { pickedRange, showPick } from "./block-selection-plugin";
import { deleteBlocks, duplicateBlocks } from "./edit-blocks";
import { moveBlocks } from "./move-blocks";
import { colorBlocks } from "./color-blocks";
import { dispatchAsOneStep } from "./apply-block-change";
import { bullets, draw, fakeView, liveState, paragraph, pickOf, textStart } from "./sample-blocks";

const picked = (state: EditorState) => pickedRange(state)?.nodes.map(draw).join(" ") ?? "nothing";
const page = (state: EditorState) => `${draw(state.doc)} | ${picked(state)}`;

function start(...names: [string, string]) {
  const state = liveState(paragraph("a"), paragraph("b"), bullets("c"), paragraph("d"));
  return state.apply(showPick(state.tr, pickOf(state.doc, ...names)));
}

function change(state: EditorState, edit: typeof deleteBlocks) {
  const { tr, pick } = edit(state, pickedRange(state)!)!;
  const view = fakeView(state);
  dispatchAsOneStep(view, showPick(tr, pick));
  return view.state;
}

function run(command: typeof undo, state: EditorState): EditorState {
  let next = state;
  command(state, (tr: Transaction) => {
    next = state.apply(tr);
  });
  return next;
}

describe("the picked blocks in the editor state", () => {
  test("nothing is picked at first", () => {
    expect(picked(liveState(paragraph("a")))).toBe("nothing");
  });

  test("a click or an arrow in the text lets go", () => {
    const state = start("a", "b");
    expect(picked(state.apply(state.tr.setSelection(TextSelection.create(state.doc, 2))))).toBe("nothing");
  });

  test("typing lets go", () => {
    const state = start("a", "b");
    expect(picked(state.apply(state.tr.insertText("x", 2)))).toBe("nothing");
  });

  test("a change from outside keeps the same blocks picked", () => {
    const state = start("b", "b");
    const next = state.apply(state.tr.insert(0, state.schema.nodes.paragraph.create(null, state.schema.text("new"))).setMeta("addToHistory", false));
    expect(picked(next)).toBe("b");
  });

  test("a change from outside that removes the block lets go", () => {
    const state = start("b", "b");
    expect(picked(state.apply(state.tr.delete(0, 6).setMeta("addToHistory", false)))).toBe("nothing");
  });

  test("a pick that is not a block is ignored", () => {
    const state = liveState(paragraph("a"));
    expect(picked(state.apply(showPick(state.tr, { anchor: 1, head: 1 })))).toBe("nothing");
  });
});

describe("undo and redo with picked blocks", () => {
  const edits: [string, typeof deleteBlocks, string][] = [
    ["move", (state, range) => moveBlocks(state, range, "down"), "-[c] a b d | a b"],
    ["duplicate", duplicateBlocks, "a b a b -[c] d | a b"],
    ["delete", deleteBlocks, "-[c] d | c"],
  ];

  for (const [name, edit, expected] of edits) {
    test(`${name} is one step and the pick comes back`, () => {
      const before = start("a", "b");
      const after = change(before, edit);
      expect(page(after)).toBe(expected);
      const undone = run(undo, after);
      expect(page(undone)).toBe("a b -[c] d | a b");
      expect(page(run(redo, undone))).toBe(expected);
      expect(undo(undone)).toBe(false);
    });
  }

  test("colour is one step too", () => {
    const before = start("a", "b");
    const after = change(before, (state, range) => colorBlocks(state, range, "textColor", "red"));
    expect(picked(after)).toBe("a b");
    expect(page(run(undo, after))).toBe("a b -[c] d | a b");
  });

  test("quick moves and the typing around them are separate steps", () => {
    const typed = start("a", "a");
    let state = typed.apply(typed.tr.insertText("1", 2));
    state = state.apply(showPick(state.tr, { anchor: 0, head: 0 }));
    state = change(state, (current, range) => moveBlocks(current, range, "down"));
    state = change(state, (current, range) => moveBlocks(current, range, "down"));
    const text = textStart(state.doc, "a1");
    state = state.apply(state.tr.insertText("2", text + 2));
    const seen = [];
    for (let next = state; undo(next); ) {
      next = run(undo, next);
      seen.push(draw(next.doc));
    }
    expect(seen).toEqual(["b -[c] a1 d", "b a1 -[c] d", "a1 b -[c] d", "a b -[c] d"]);
  });

  test("undo while typing never picks blocks", () => {
    const state = liveState(paragraph("a"));
    const typed = state.apply(state.tr.insertText("x", 1));
    expect(picked(run(undo, typed))).toBe("nothing");
  });
});
