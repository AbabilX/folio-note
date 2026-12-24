import { describe, expect, test } from "bun:test";
import { addOption, changeOption, findOption, removeOption } from "./option-edits";
import { makeOption } from "./test-fixtures";

const options = [makeOption(1, "High"), makeOption(7, "Low")];

describe("option edits", () => {
  test("a new option gets the next id and a colour that is not used yet", () => {
    const { options: next, added } = addOption(options, "  Middle  ", 0)!;
    expect(added).toMatchObject({ id: 8, name: "Middle" });
    expect(added.color).not.toBe("blue");
    expect(next).toEqual([...options, added]);
  });

  test("a blank name, a known name and a full list add nothing", () => {
    expect(addOption(options, "  ")).toBeNull();
    expect(addOption(options, "hIGH")).toBeNull();
    const full = Array.from({ length: 100 }, (_, index) => makeOption(index + 1, `Option ${index}`));
    expect(addOption(full, "One more")).toBeNull();
  });

  test("finds by name without letter case and Bangla spelling differences", () => {
    expect(findOption(options, " low ")?.id).toBe(7);
    expect(findOption([makeOption(3, "বড়")], "বড\u09bc")?.id).toBe(3);
  });

  test("a rename to a taken or empty name is refused", () => {
    expect(changeOption(options, 1, { name: "low" })).toBeNull();
    expect(changeOption(options, 1, { name: " " })).toBeNull();
    expect(changeOption(options, 1, { name: "HIGH", color: "red" })![0]).toEqual({ id: 1, name: "HIGH", color: "red" });
  });

  test("removes one option", () => {
    expect(removeOption(options, 1)).toEqual([options[1]]);
  });
});

test("a new option never takes the id of one that was deleted", () => {
  const first = addOption([], "High", 1000)!;
  const second = addOption(first.options, "Low", 1000)!;
  const without = removeOption(second.options, second.added.id);
  const third = addOption(without, "Medium", 1005)!;
  expect(second.added.id).toBeGreaterThan(first.added.id);
  expect(third.added.id).toBeGreaterThan(second.added.id);
});
