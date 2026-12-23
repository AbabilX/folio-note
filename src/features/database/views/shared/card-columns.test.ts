import { describe, expect, test } from "bun:test";
import { listColumns } from "../../model/field-ref";
import { FIELDS, makeRow } from "../../model/test-fixtures";
import { parseViewConfig } from "../../model/view-config";
import { cardColumns } from "./card-columns";

const columns = listColumns(FIELDS);
const config = parseViewConfig(JSON.stringify({ order: ["title", "status", "f:2", "f:6"], hidden: ["url", "date", "tags", "edited", "f:1", "f:3", "f:4", "f:5", "f:7"] }), columns, "board");

describe("cardColumns", () => {
  test("lists shown properties that have a value, without the title", () => {
    const row = makeRow(1, "A", { status: "done", values: { 2: "5" } });
    expect(cardColumns(columns, config, row).map((column) => column.ref)).toEqual(["status", "f:2"]);
  });

  test("an empty row shows no properties", () => {
    expect(cardColumns(columns, config, makeRow(1, "A"))).toEqual([]);
  });
});
