import { describe, expect, test } from "bun:test";
import { describeStep, workedLabel } from "./steps";

const titleOf = (id: number) => (id === 7 ? "Statistics notes" : undefined);

describe("describeStep", () => {
  test("names the page from the tree", () => {
    expect(describeStep("read_page", '{"page_id":7}', titleOf)).toBe("Read page · Statistics notes");
    expect(describeStep("edit_page", '{"page_id":7}', titleOf)).toBe("Edited page · Statistics notes");
  });

  test("uses the title or query from the input", () => {
    expect(describeStep("create_page", '{"title":"Plan"}', titleOf)).toBe("Created page · Plan");
    expect(describeStep("search", '{"query":"launch"}', titleOf)).toBe("Searched · 'launch'");
  });

  test("unknown input still reads well", () => {
    expect(describeStep("list_spaces", "{}", titleOf)).toBe("Listed spaces");
    expect(describeStep("read_page", "not json", titleOf)).toBe("Read page");
    expect(describeStep("read_page", '{"page_id":99}', titleOf)).toBe("Read page · #99");
  });
});

describe("workedLabel", () => {
  test("seconds, minutes and steps", () => {
    expect(workedLabel(21, 4)).toBe("Worked 21s · 4 steps");
    expect(workedLabel(75, 1)).toBe("Worked 1m 15s · 1 step");
    expect(workedLabel(3, 0)).toBe("Worked 3s");
  });
});
