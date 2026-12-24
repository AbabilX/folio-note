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

  test("a refused undo of a toggle leaves the step before it alone", () => {
    const history = createEditHistory();
    history.push([{ rowId: 1, ref: "f:1", before: null, after: "1" }]);
    history.push([{ rowId: 1, ref: "f:1", before: "1", after: null }]);
    history.discard(history.undo()![0]);
    expect(history.undo()).toEqual([{ rowId: 1, ref: "f:1", before: null, after: "1" }]);
  });
});

test("undoing a step does not turn round the order it is redone in", () => {
  const history = createEditHistory();
  const step = [
    { rowId: 1, ref: "title" as const, before: "a", after: "b" },
    { rowId: 2, ref: "title" as const, before: "c", after: "d" },
  ];
  history.push(step);
  history.undo()?.reverse();
  expect(history.redo()?.map((edit) => edit.rowId)).toEqual([1, 2]);
});
