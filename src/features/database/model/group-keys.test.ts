import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { FIELDS } from "./test-fixtures";
import { parseViewConfig, serialiseViewConfig } from "./view-config";

const parse = (value: unknown) => parseViewConfig(JSON.stringify(value), listColumns(FIELDS), "board");

describe("hidden and folded groups", () => {
  test("survive a round trip", () => {
    const config = parse({ hiddenGroups: ["status:done"], foldedGroups: ["status:", "status:"] });
    expect(parse(JSON.parse(serialiseViewConfig(config)))).toEqual(config);
    expect(config.foldedGroups).toEqual(["status:"]);
  });

  test("damaged or endless lists are cleaned", () => {
    expect(parse({ hiddenGroups: "x", foldedGroups: [1, null, {}] }).hiddenGroups).toBeUndefined();
    const many = Array.from({ length: 5000 }, (_, index) => `status:${index}`);
    expect(parse({ hiddenGroups: many }).hiddenGroups?.length).toBe(200);
  });
});
