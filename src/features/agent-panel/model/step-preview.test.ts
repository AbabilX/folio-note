import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import { highlightParts, PREVIEW_LIMIT, stepPreview } from "./step-preview";

const card = (change: Partial<ToolCard>): ToolCard => ({ id: "t", title: "Read", kind: "read", status: "completed", ...change });

describe("stepPreview", () => {
  test("read_page shows numbered lines", () => {
    const output = "# Notes\npage 7 · lines 1-2 of 2 · revision r1\n     1\t# Title\n     2\tBody text\n";
    expect(stepPreview(card({ folio_tool: "read_page", output }))).toEqual({
      kind: "lines",
      rows: [{ number: 1, text: "# Title" }, { number: 2, text: "Body text" }],
    });
  });

  test("page_outline shows headings with their level", () => {
    const output = "# N\npage 7 · 9 lines · revision r · 2 headings\nlines 1-2: (before the first heading, 1 block)\nlines 3-5: Intro (2 blocks)\nlines 6-9:   Details (1 block)\n";
    expect(stepPreview(card({ folio_tool: "page_outline", output }))).toEqual({
      kind: "outline",
      rows: [{ level: 1, text: "Intro", lines: "3–5" }, { level: 2, text: "Details", lines: "6–9" }],
    });
  });

  test("grep shows each match with page and line", () => {
    const output = '2 matches in 1 item for "mean"\n7 · page · Stats · line 4: the mean is 3\n7 · page · Stats · line 9: mean again';
    expect(stepPreview(card({ folio_tool: "grep", input: { query: "mean" }, output }))).toEqual({
      kind: "matches",
      query: "mean",
      rows: [{ pageId: 7, title: "Stats", line: 4, text: "the mean is 3" }, { pageId: 7, title: "Stats", line: 9, text: "mean again" }],
    });
  });

  test("search shows each result with its snippet", () => {
    const output = 'Results for "x":\n[page 4] 📄 Plan (space 1)\n    some x here\n[folder 5] Docs (space 1)';
    expect(stepPreview(card({ folio_tool: "search", input: { query: "x" }, output }))).toEqual({
      kind: "matches",
      query: "x",
      rows: [{ pageId: 4, title: "📄 Plan", text: "some x here" }, { pageId: 5, title: "Docs", text: "" }],
    });
  });

  test("list_tree shows a compact tree", () => {
    const output = "- [folder 1] Docs\n  - [page 2] Plan";
    expect(stepPreview(card({ folio_tool: "list_tree", output }))).toEqual({
      kind: "tree",
      rows: [{ depth: 0, text: "Docs", nodeKind: "folder" }, { depth: 1, text: "Plan", nodeKind: "page" }],
    });
  });

  test("other read and search tools show plain text", () => {
    expect(stepPreview(card({ title: "Read a.ts", output: "line one\nline two" }))).toEqual({
      kind: "lines",
      rows: [{ text: "line one" }, { text: "line two" }],
    });
  });

  test("no preview for writes, running, failed or empty steps", () => {
    expect(stepPreview(card({ folio_tool: "edit_lines", kind: "edit", output: "done" }))).toBeNull();
    expect(stepPreview(card({ folio_tool: "read_page", status: "running" }))).toBeNull();
    expect(stepPreview(card({ folio_tool: "read_page", status: "failed", output: "no page" }))).toBeNull();
    expect(stepPreview(card({ folio_tool: "read_page", output: "" }))).toBeNull();
  });

  test("huge output is cut to a small preview", () => {
    const output = Array.from({ length: 5000 }, (_, index) => `${String(index + 1).padStart(6)}\t${"x".repeat(50)}`).join("\n");
    const preview = stepPreview(card({ folio_tool: "read_page", output }));
    const size = preview && preview.kind === "lines" ? preview.rows.reduce((total, row) => total + row.text.length, 0) : 0;
    expect(size).toBeLessThanOrEqual(PREVIEW_LIMIT);
    expect(size).toBeGreaterThan(0);
  });
});

describe("highlightParts", () => {
  test("splits text around the query, ignoring case", () => {
    expect(highlightParts("The Mean and mean", "mean")).toEqual([
      { text: "The ", hit: false },
      { text: "Mean", hit: true },
      { text: " and ", hit: false },
      { text: "mean", hit: true },
    ]);
  });

  test("no query leaves the text whole", () => {
    expect(highlightParts("abc", "")).toEqual([{ text: "abc", hit: false }]);
  });
});
