import { describe, expect, test } from "bun:test";
import { listColumns } from "../../model/field-ref";
import { FIELDS } from "../../model/test-fixtures";
import { parseViewConfig, serialiseViewConfig } from "../../model/view-config";
import { clampWidth, gridTemplate, moveColumn, tableColumns, tableWidth } from "./table-columns";

const columns = listColumns(FIELDS.slice(0, 3));
const config = parseViewConfig(JSON.stringify({ hidden: ["tags", "url", "edited"] }), columns, "table");
const refs = (next = config) => tableColumns(columns, next).map(({ ref }) => ref);

describe("table columns", () => {
  test("the title is always the first column", () => {
    const odd = parseViewConfig(JSON.stringify({ order: ["status", "title"] }), columns, "table");
    expect(refs(odd)[0]).toBe("title");
    expect(refs()).toEqual(["title", "status", "date", "f:1", "f:2", "f:3"]);
  });

  test("a moved column lands between its new neighbours and stays there after saving", () => {
    const moved = moveColumn(config, columns, 5, 1);
    expect(refs(moved)).toEqual(["title", "f:3", "status", "date", "f:1", "f:2"]);
    expect(refs(parseViewConfig(serialiseViewConfig(moved), columns, "table"))).toEqual(refs(moved));
    expect(refs(moveColumn(config, columns, 1, 5))).toEqual(["title", "date", "f:1", "f:2", "f:3", "status"]);
  });

  test("the title does not move and nothing goes before it", () => {
    expect(moveColumn(config, columns, 0, 3)).toBe(config);
    expect(refs(moveColumn(config, columns, 3, 0))).toEqual(["title", "f:1", "status", "date", "f:2", "f:3"]);
    expect(moveColumn(config, columns, 2, 2)).toBe(config);
  });

  test("widths come from the view, then from the kind", () => {
    const shown = tableColumns(columns, config).slice(0, 2);
    expect(gridTemplate(shown, { status: 200 })).toBe("280px 200px minmax(44px, 1fr)");
    expect(tableWidth(shown, { status: 200 })).toBe(524);
    expect(clampWidth(5)).toBe(60);
    expect(clampWidth(5000)).toBe(1200);
    expect(clampWidth(100.4)).toBe(100);
  });
});
