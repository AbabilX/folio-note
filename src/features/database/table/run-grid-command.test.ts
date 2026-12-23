import { describe, expect, test } from "bun:test";
import { listColumns } from "../model/field-ref";
import { FIELDS, makeRow } from "../model/test-fixtures";
import type { CellSpot, GridShape } from "./model/grid-cursor";
import type { GridCommand } from "./model/grid-keys";
import { runGridCommand, type GridActions } from "./run-grid-command";

const columns = listColumns(FIELDS);
const rows = [makeRow(10, "One"), makeRow(11, "Two")];
const shape: GridShape = { rowIds: [10, 11], refs: columns.map(({ ref }) => ref) };

function run(command: GridCommand, active: CellSpot | null, isRange = false) {
  const log: string[] = [];
  const say = (name: string) => (...input: unknown[]) => void log.push([name, ...input.map((item) => JSON.stringify(item))].join(" "));
  const actions: GridActions = {
    select: say("select"),
    selectAll: say("all"),
    startEditing: say("edit"),
    toggle: say("toggle"),
    clearCells: say("clear"),
    openRow: say("open"),
    focusHeader: say("header"),
    undo: say("undo"),
    redo: say("redo"),
  };
  const handled = runGridCommand(command, { active, isRange, shape, columns, actions });
  return { log, handled };
}

const at = (rowId: number, ref: CellSpot["ref"]) => ({ rowId, ref });
const down: GridCommand = { type: "move", rows: 1, columns: 0, extend: false };
const up: GridCommand = { type: "move", rows: -1, columns: 0, extend: false };

describe("runGridCommand", () => {
  test("arrows select the next cell", () => {
    expect(run(down, at(10, "status")).log).toEqual(['select {"rowId":11,"ref":"status"} false']);
    expect(run(down, null).log).toEqual(['select {"rowId":10,"ref":"title"} false']);
  });

  test("Up from the first row goes to the column header", () => {
    expect(run(up, at(10, "status")).log).toEqual(['header "status"']);
    expect(run({ ...up, extend: true }, at(10, "status")).log).toEqual(['select {"rowId":10,"ref":"status"} true']);
  });

  test("Tab moves on and leaves the table after the last cell", () => {
    expect(run({ type: "tab", direction: 1 }, at(10, "edited")).log).toEqual(['select {"rowId":11,"ref":"title"}']);
    expect(run({ type: "tab", direction: 1 }, at(11, "edited"))).toEqual({ log: [], handled: false });
    expect(run({ type: "tab", direction: -1 }, null).handled).toBe(false);
  });

  test("Enter and typing edit, a checkbox flips instead", () => {
    expect(run({ type: "edit", draft: "a" }, at(10, "title")).log).toEqual(['edit {"rowId":10,"ref":"title"} "a"']);
    expect(run({ type: "edit", draft: null }, at(10, "f:6")).log).toEqual(['toggle {"rowId":10,"ref":"f:6"}']);
    expect(run({ type: "space" }, at(10, "f:6")).log).toEqual(['toggle {"rowId":10,"ref":"f:6"}']);
    expect(run({ type: "space" }, at(10, "f:1")).log).toEqual(['edit {"rowId":10,"ref":"f:1"} null']);
    expect(run({ type: "edit", draft: "a" }, at(10, "f:6")).log).toEqual([]);
  });

  test("an input method gets a blank editor and its key is not swallowed", () => {
    expect(run({ type: "compose" }, at(10, "f:1"))).toEqual({ log: ['edit {"rowId":10,"ref":"f:1"} ""'], handled: false });
    expect(run({ type: "compose" }, at(10, "f:6")).log).toEqual([]);
  });

  test("Escape first drops a range, then the cell, then does nothing", () => {
    expect(run({ type: "escape" }, at(10, "title"), true).log).toEqual(['select {"rowId":10,"ref":"title"}']);
    expect(run({ type: "escape" }, at(10, "title")).log).toEqual(["select null"]);
    expect(run({ type: "escape" }, null).handled).toBe(false);
  });

  test("clear, open, undo and redo", () => {
    expect(run({ type: "clear" }, at(10, "title")).log).toEqual(["clear"]);
    expect(run({ type: "open" }, at(11, "title")).log).toEqual(["open 11"]);
    expect(run({ type: "undo" }, null).log).toEqual(["undo"]);
    expect(run({ type: "redo" }, null).log).toEqual(["redo"]);
  });
});
