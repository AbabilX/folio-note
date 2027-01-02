import { expect, test } from "bun:test";
import { templates } from "./templates";
import { widgetProblem } from "./widget-problem";

const bars = { version: 1, type: "bars", title: "T", items: [{ label: "a", value: 1 }] };

test("good and empty blocks have no problem", () => {
  for (const template of templates) expect(widgetProblem(JSON.stringify(template))).toBeNull();
  expect(widgetProblem("  ")).toBeNull();
});

test("says what is wrong", () => {
  expect(widgetProblem("{oops")).toContain("not valid JSON");
  expect(widgetProblem(" ".repeat(65537) + "{}")).toContain("too long");
  expect(widgetProblem(JSON.stringify({ ...bars, type: "radar" }))).toContain("type");
  expect(widgetProblem("null")).toContain("type");
  expect(widgetProblem(JSON.stringify({ ...bars, items: [{ label: "a", value: -1 }] }))).toContain("fields");
});
