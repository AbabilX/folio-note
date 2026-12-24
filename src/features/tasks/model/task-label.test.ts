import { describe, expect, test } from "bun:test";
import { matchesSearch, placeLabel, taskKey, taskLabel } from "./task-label";
import { entry, page } from "./test-entries";

describe("taskLabel", () => {
  test("hides dates and leaves the rest", () => {
    expect(taskLabel(entry({ text: "Pay @2026-12-30 rent" }))).toBe("Pay rent");
    expect(taskLabel(entry({ text: "mail a@2026-12-30" }))).toBe("mail a@2026-12-30");
    expect(taskLabel(entry({ text: "due @2026-13-40" }))).toBe("due @2026-13-40");
  });

  test("names an empty task", () => {
    expect(taskLabel(entry({ text: "@2026-12-30" }))).toBe("Untitled task");
    expect(taskLabel(entry({ index: null, text: "" }))).toBe("Untitled");
  });

  test("key tells a page entry from a to-do", () => {
    expect(taskKey(entry({ page: page(4), index: 2 }))).toBe("4:2");
    expect(taskKey(entry({ page: page(4), index: null }))).toBe("4:page");
  });

  test("search looks at text and page name, without letter case", () => {
    const item = entry({ text: "Pay Rent", page: page(1, "বাড়ি") });
    expect(matchesSearch(item, "rent")).toBe(true);
    expect(matchesSearch(item, "বাড়ি")).toBe(true);
    expect(matchesSearch(item, "  ")).toBe(true);
    expect(matchesSearch(item, "milk")).toBe(false);
  });
});

describe("placeLabel", () => {
  const database = page(90, "Project tracker");
  const inside = (parentId: number | null) => entry({ index: null, page: { ...page(4), parent_id: parentId } });

  test("a to-do shows the page it is written on", () => {
    expect(placeLabel(entry({ page: page(4, "Home work") }), [database])).toBe("Home work");
    expect(placeLabel(entry({ page: page(4, "") }), [])).toBe("Untitled");
  });

  test("a page with a status shows where it lives, not its own name again", () => {
    expect(placeLabel(inside(90), [database])).toBe("Project tracker");
  });

  test("a page at the top level, or with an unknown parent, just says Page", () => {
    expect(placeLabel(inside(null), [database])).toBe("Page");
    expect(placeLabel(inside(12345), [database])).toBe("Page");
  });
});
