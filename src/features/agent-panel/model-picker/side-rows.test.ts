import { describe, expect, test } from "bun:test";
import { sessionInfo } from "../model/fixtures";
import { buildSideRows, hasSideOptions } from "./side-rows";

describe("buildSideRows", () => {
  test("lists non-model and non-mode options only", () => {
    const rows = buildSideRows(sessionInfo());
    expect(rows.map((row) => row.kind)).toEqual(["header", "value", "value"]);
    expect(rows[0]).toMatchObject({ name: "Effort" });
    expect(rows[2]).toMatchObject({ optionId: "effort", valueId: "high", name: "High", selected: true });
  });

  test("without a session or extra options returns empty", () => {
    expect(buildSideRows(null)).toEqual([]);
    expect(buildSideRows(sessionInfo({ options: [sessionInfo().options[0], sessionInfo().options[2]] }))).toEqual([]);
  });
});

describe("hasSideOptions", () => {
  test("true only when the agent offers options beyond model and mode", () => {
    expect(hasSideOptions(sessionInfo())).toBe(true);
    expect(hasSideOptions(sessionInfo({ options: [sessionInfo().options[0], sessionInfo().options[2]] }))).toBe(false);
  });
});
