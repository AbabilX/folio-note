import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import { stepKind, stepMeta, stepTarget, stepVerb } from "./step-info";

const titleOf = (id: number) => (id === 7 ? "Statistics notes" : id === 2 ? "Archive" : undefined);
const card = (change: Partial<ToolCard>): ToolCard => ({ id: "t", title: "Read", kind: "read", status: "completed", ...change });

describe("stepKind", () => {
  test("folio tools map to an icon kind", () => {
    expect(stepKind(card({ folio_tool: "read_page" }))).toBe("read");
    expect(stepKind(card({ folio_tool: "read_attachment" }))).toBe("read");
    expect(stepKind(card({ folio_tool: "page_outline" }))).toBe("outline");
    expect(stepKind(card({ folio_tool: "grep" }))).toBe("search");
    expect(stepKind(card({ folio_tool: "list_tree" }))).toBe("list");
    expect(stepKind(card({ folio_tool: "create_page" }))).toBe("create");
    expect(stepKind(card({ folio_tool: "edit_lines" }))).toBe("edit");
    expect(stepKind(card({ folio_tool: "move_node" }))).toBe("move");
    expect(stepKind(card({ folio_tool: "rename_node" }))).toBe("rename");
    expect(stepKind(card({ folio_tool: "trash_node" }))).toBe("trash");
  });

  test("overview tools read as lists, space tools as create and rename", () => {
    for (const tool of ["list_tasks", "backlinks", "recent_pages", "list_essentials", "list_icons"]) {
      expect(stepKind(card({ folio_tool: tool }))).toBe("list");
    }
    expect(stepKind(card({ folio_tool: "create_space" }))).toBe("create");
    expect(stepKind(card({ folio_tool: "rename_space" }))).toBe("rename");
  });

  test("template and daily note tools read as list and create", () => {
    expect(stepKind(card({ folio_tool: "list_templates" }))).toBe("list");
    expect(stepKind(card({ folio_tool: "create_from_template" }))).toBe("create");
    expect(stepKind(card({ folio_tool: "open_daily_note" }))).toBe("create");
  });

  test("page property tools read as lists and an edit", () => {
    expect(stepKind(card({ folio_tool: "list_tags" }))).toBe("list");
    expect(stepKind(card({ folio_tool: "find_pages" }))).toBe("list");
    expect(stepKind(card({ folio_tool: "set_properties" }))).toBe("edit");
  });

  test("other tools map by the agent's kind", () => {
    expect(stepKind(card({ kind: "execute" }))).toBe("command");
    expect(stepKind(card({ kind: "fetch" }))).toBe("web");
    expect(stepKind(card({ kind: "search" }))).toBe("search");
    expect(stepKind(card({ kind: "edit" }))).toBe("edit");
    expect(stepKind(card({ kind: "think" }))).toBe("other");
  });
});

describe("stepVerb", () => {
  test("folio tools use a past-tense verb, others their title", () => {
    expect(stepVerb(card({ folio_tool: "read_page" }))).toBe("Read page");
    expect(stepVerb(card({ folio_tool: "set_task" }))).toBe("Set task");
    expect(stepVerb(card({ title: "WebSearch" }))).toBe("WebSearch");
  });
});

describe("stepTarget", () => {
  test("a page id becomes a page chip", () => {
    expect(stepTarget(card({ folio_tool: "read_page", input: { page_id: 7 } }), titleOf)).toEqual({ pageId: 7, text: "Statistics notes" });
    expect(stepTarget(card({ folio_tool: "read_page", input: { page_id: 9 } }), titleOf)).toEqual({ pageId: 9, text: "#9" });
  });

  test("queries and names are plain text", () => {
    expect(stepTarget(card({ folio_tool: "grep", input: { query: "mean" } }), titleOf)).toEqual({ text: "“mean”" });
    expect(stepTarget(card({ folio_tool: "create_page", input: { title: "Plan", parent_id: 2 } }), titleOf)).toEqual({ text: "Plan" });
    expect(stepTarget(card({ folio_tool: "list_spaces", input: {} }), titleOf)).toBeNull();
    expect(stepTarget(card({ title: "Bash" }), titleOf)).toBeNull();
  });
});

describe("stepMeta", () => {
  test("read steps show their line range", () => {
    const output = "# Notes\npage 7 · lines 1-40 of 120 · revision r1\n     1\tA\n";
    expect(stepMeta(card({ folio_tool: "read_page", output }), titleOf)).toBe("lines 1–40 of 120");
    expect(stepMeta(card({ folio_tool: "read_page", status: "running", input: { page_id: 7, start_line: 3, end_line: 5 } }), titleOf)).toBe("lines 3–5");
  });

  test("outline, grep and search show counts", () => {
    expect(stepMeta(card({ folio_tool: "page_outline", output: "# N\npage 7 · 9 lines · revision r · 3 headings\n" }), titleOf)).toBe("3 headings");
    expect(stepMeta(card({ folio_tool: "grep", output: '12 matches in 3 items for "a"\n1 · page · A · line 1: a' }), titleOf)).toBe("12 matches");
    expect(stepMeta(card({ folio_tool: "search", output: 'Results for "a":\n[page 1] A (space 1)\n    x\n[page 2] B (space 1)' }), titleOf)).toBe("2 results");
    expect(stepMeta(card({ folio_tool: "search", output: 'No matches for "a".' }), titleOf)).toBe("no results");
  });

  test("moves name the destination", () => {
    expect(stepMeta(card({ folio_tool: "move_node", input: { node_id: 7, parent_id: 2 } }), titleOf)).toBe("to Archive");
    expect(stepMeta(card({ folio_tool: "move_node", input: { node_id: 7, parent_id: null } }), titleOf)).toBe("to Top level");
  });

  test("anything else has no meta", () => {
    expect(stepMeta(card({ title: "Bash", output: "ok" }), titleOf)).toBe("");
  });
});

describe("database steps", () => {
  test("have the right kind and point at the database", () => {
    expect(stepKind(card({ folio_tool: "read_database" }))).toBe("read");
    expect(stepKind(card({ folio_tool: "create_database" }))).toBe("create");
    expect(stepKind(card({ folio_tool: "add_database_row" }))).toBe("create");
    expect(stepTarget(card({ folio_tool: "read_database", input: { database_id: 7 } }), () => "Tracker")).toEqual({ pageId: 7, text: "Tracker" });
  });
});
