import { describe, expect, test } from "bun:test";
import { shownColumns } from "./column-visibility";
import { listColumns } from "./field-ref";
import { FIELDS } from "./test-fixtures";
import { configForKind, startingConfig, uniqueName, VIEW_KINDS } from "./view-kinds";
import { parseViewConfig } from "./view-config";

const columns = listColumns(FIELDS);

describe("view kinds", () => {
  test("every kind has a label and a starting config that shows the title first", () => {
    for (const { kind } of VIEW_KINDS) {
      expect(shownColumns(columns, startingConfig(kind, columns))[0].ref).toBe("title");
    }
    expect(startingConfig("board", columns).group).toBe("status");
    expect(startingConfig("calendar", columns).dateField).toBe("date");
  });

  test("a table view turned into cards keeps filters and shown properties", () => {
    const table = parseViewConfig(
      JSON.stringify({ hidden: ["url", "edited", "f:1"], filters: [{ id: 1, field: "status", op: "is", value: "todo" }] }),
      columns,
      "table",
    );
    const board = parseViewConfig(JSON.stringify(configForKind(table, columns)), columns, "board");
    expect(board.filters).toEqual(table.filters);
    expect(shownColumns(columns, board).map(({ ref }) => ref)).toEqual(shownColumns(columns, table).map(({ ref }) => ref));
  });

  test("a name that is taken gets a number", () => {
    expect(uniqueName("Table", ["Board"], 60)).toBe("Table");
    expect(uniqueName("Table", ["table", "Table 2"], 60)).toBe("Table 3");
    expect(uniqueName("অ".repeat(60), ["অ".repeat(60)], 60)).toBe(`${"অ".repeat(58)} 2`);
  });
});
