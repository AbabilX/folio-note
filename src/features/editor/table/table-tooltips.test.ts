import { describe, expect, test } from "bun:test";
import { actionTooltip, TABLE_ACTIONS } from "./table-actions";

describe("table toolbar tooltips", () => {
  test("every button gets a tooltip that starts with its name", () => {
    for (const action of TABLE_ACTIONS) expect(actionTooltip(action).startsWith(action.title)).toBe(true);
  });

  test("delete table names its keyboard shortcut", () => {
    const deleteTable = TABLE_ACTIONS.find((action) => action.id === "deleteTable")!;
    expect(actionTooltip(deleteTable)).toBe("Delete table (select all cells, then ⌫)");
  });

  test("actions without a shortcut show just their name", () => {
    const rowBefore = TABLE_ACTIONS.find((action) => action.id === "rowBefore")!;
    expect(actionTooltip(rowBefore)).toBe("Add row above");
  });
});
