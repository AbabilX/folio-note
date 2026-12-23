import { describe, expect, test } from "bun:test";
import { makeRow } from "../../../model/test-fixtures";
import { boardColumns, toggleKey } from "./board-columns";

const groups = [
  { key: "", label: "No Status", rows: [] },
  { key: "todo", label: "To do", rows: [makeRow(1, "A")] },
  { key: "done", label: "Done", rows: [] },
];

describe("boardColumns", () => {
  test("splits shown and hidden groups and folds only empty ones", () => {
    const { shown, hidden } = boardColumns(groups, "status", { hiddenGroups: ["status:"], foldedGroups: ["status:todo", "status:done"] });
    expect(hidden.map((column) => column.id)).toEqual(["status:"]);
    expect(shown.map((column) => [column.id, column.folded])).toEqual([["status:todo", false], ["status:done", true]]);
  });

  test("toggleKey adds and removes", () => {
    expect(toggleKey(undefined, "a")).toEqual(["a"]);
    expect(toggleKey(["a", "b"], "a")).toEqual(["b"]);
  });
});
