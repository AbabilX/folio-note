import { describe, expect, test } from "bun:test";
import { createEditHistory } from "./edit-history";

const edit = (after: string) => ({ rowId: 1, ref: "title" as const, before: "", after });

describe("createEditHistory", () => {
  test("undo and redo, a new step clears redo", () => {
    const history = createEditHistory();
    history.push([edit("a")]);
    history.push([edit("b")]);
    expect(history.undo()?.[0].after).toBe("b");
    expect(history.redo()?.[0].after).toBe("b");
    history.undo();
    history.push([edit("c")]);
    expect(history.redo()).toBeNull();
    expect(history.canUndo()).toBe(true);
  });

  test("keeps at most 100 steps", () => {
    const history = createEditHistory();
    for (let index = 0; index < 150; index += 1) history.push([edit(String(index))]);
    let count = 0;
    while (history.undo()) count += 1;
    expect(count).toBe(100);
  });

  test("a discarded edit leaves no empty step", () => {
    const history = createEditHistory();
    const bad = edit("bad");
    history.push([bad]);
    history.discard(bad);
    expect(history.canUndo()).toBe(false);
  });
});
