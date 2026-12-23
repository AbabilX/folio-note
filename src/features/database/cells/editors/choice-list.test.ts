import { describe, expect, test } from "bun:test";
import { canCreateChoice, filterChoices, startIndex, type Choice } from "./choice-list";

const choices: Choice[] = [
  { key: "1", label: "High", chip: null },
  { key: "2", label: "বড় কাজ", chip: null },
  { key: "3", label: "Low", chip: null },
];

describe("choice list", () => {
  test("filters while typing, also in Bangla", () => {
    expect(filterChoices(choices, " hi ").map(({ key }) => key)).toEqual(["1"]);
    expect(filterChoices(choices, "বড\u09bc").map(({ key }) => key)).toEqual(["2"]);
    expect(filterChoices(choices, "")).toEqual(choices);
  });

  test("offers to create only a name that is new", () => {
    expect(canCreateChoice(choices, "Middle")).toBe(true);
    expect(canCreateChoice(choices, " HIGH ")).toBe(false);
    expect(canCreateChoice(choices, "  ")).toBe(false);
  });

  test("one choice starts on the picked one, many choices start on nothing until something is typed", () => {
    expect(startIndex(choices, ["3"], false, "")).toBe(2);
    expect(startIndex(choices, [], false, "")).toBe(0);
    expect(startIndex(choices, ["3"], true, "")).toBe(-1);
    expect(startIndex(choices, ["3"], true, "h")).toBe(0);
  });
});
