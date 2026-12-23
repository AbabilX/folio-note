import { describe, expect, test } from "bun:test";
import { countDue, DONE_LIMIT, groupTasks } from "./group-tasks";
import { entry, page } from "./test-entries";

const TODAY = "2026-12-24";

function texts(sectionId: string, entries: Parameters<typeof groupTasks>[0]) {
  return groupTasks(entries, TODAY).find((section) => section.id === sectionId)?.entries.map((item) => item.text);
}

describe("groupTasks", () => {
  test("puts each open task in the section of its date", () => {
    const entries = [
      entry({ text: "old", date: "2026-12-23" }),
      entry({ text: "now", date: TODAY }),
      entry({ text: "tomorrow", date: "2026-12-25" }),
      entry({ text: "week", date: "2026-12-31" }),
      entry({ text: "later", date: "2027-01-01" }),
      entry({ text: "free" }),
    ];
    const sections = groupTasks(entries, TODAY);
    expect(sections.map((section) => section.id)).toEqual(["overdue", "today", "week", "later", "none"]);
    expect(texts("week", entries)).toEqual(["tomorrow", "week"]);
    expect(texts("later", entries)).toEqual(["later"]);
    expect(texts("overdue", entries)).toEqual(["old"]);
  });

  test("leaves out empty sections", () => {
    expect(groupTasks([], TODAY)).toEqual([]);
    expect(groupTasks([entry()], TODAY).map((section) => section.title)).toEqual(["No date"]);
  });

  test("sorts dated sections by date and keeps the given order on a tie", () => {
    const entries = [entry({ text: "b", date: "2026-12-20" }), entry({ text: "a", date: "2026-12-10" }), entry({ text: "c", date: "2026-12-20" })];
    expect(texts("overdue", entries)).toEqual(["a", "b", "c"]);
  });

  test("done tasks go last, the most recently edited page first, at most 50", () => {
    const entries = [entry({ text: "old", done: true, page: page(1) }), entry({ text: "new", done: true, page: page(9) }), entry({ text: "mid", done: true, page: page(5) })];
    expect(texts("done", entries)).toEqual(["new", "mid", "old"]);
    const many = Array.from({ length: 80 }, (_, index) => entry({ text: String(index), done: true }));
    expect(texts("done", many)).toHaveLength(DONE_LIMIT);
    expect(DONE_LIMIT).toBe(50);
  });

  test("a damaged date counts as no date", () => {
    expect(texts("none", [entry({ text: "bad", date: "2026-13-40" })])).toEqual(["bad"]);
  });
});

describe("countDue", () => {
  test("counts open overdue and today only", () => {
    const entries = [entry({ date: "2026-12-01" }), entry({ date: TODAY }), entry({ date: TODAY, done: true }), entry({ date: "2026-12-25" }), entry()];
    expect(countDue(entries, TODAY)).toBe(2);
  });
});
