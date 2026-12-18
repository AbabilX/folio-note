import { describe, expect, test } from "bun:test";
import { sessionInfo } from "../model/fixtures";
import { buildSideRows, hasSideOptions } from "./side-rows";

describe("buildSideRows", () => {
  test("a section per non-model option, then the notes switch", () => {
    const rows = buildSideRows(sessionInfo(), true);
    expect(rows.map((row) => row.kind)).toEqual(["header", "value", "value", "header", "value", "value", "writes"]);
    expect(rows[0]).toMatchObject({ name: "Effort" });
    expect(rows[2]).toMatchObject({ optionId: "effort", valueId: "high", name: "High", selected: true });
    expect(rows.at(-1)).toMatchObject({ kind: "writes", on: true });
  });

  test("without a session only the switch is left", () => {
    expect(buildSideRows(null, false)).toEqual([{ kind: "writes", key: "writes", on: false }]);
  });
});

describe("hasSideOptions", () => {
  test("true when the agent offers anything besides the model", () => {
    expect(hasSideOptions(sessionInfo())).toBe(true);
    expect(hasSideOptions(sessionInfo({ options: [sessionInfo().options[0]] }))).toBe(false);
  });
});
