import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import { changedLines, endLabel, inputPreview, isNotesWriteDone, toolLabel, workedLabel } from "./steps";

const titleOf = (id: number) => (id === 7 ? "Statistics notes" : undefined);
const card = (change: Partial<ToolCard>): ToolCard => ({ id: "t", title: "Read", kind: "read", status: "completed", ...change });

describe("inputPreview", () => {
  test("names the page and the lines", () => {
    expect(inputPreview({ page_id: 7, start_line: 3, end_line: 5 }, titleOf)).toBe("Statistics notes · lines 3–5");
    expect(inputPreview({ page_id: 99, line: 2 }, titleOf)).toBe("#99 · line 2");
    expect(inputPreview({ page_id: 7, after_line: 4 }, titleOf)).toBe("Statistics notes · after line 4");
  });

  test("uses a query, title, path or command", () => {
    expect(inputPreview({ query: "launch" }, titleOf)).toBe("'launch'");
    expect(inputPreview({ title: "Plan" }, titleOf)).toBe("Plan");
    expect(inputPreview({ file_path: "/a/b.md" }, titleOf)).toBe("/a/b.md");
    expect(inputPreview({ command: "ls -la" }, titleOf)).toBe("ls -la");
  });

  test("anything else is empty", () => {
    expect(inputPreview({}, titleOf)).toBe("");
    expect(inputPreview("text", titleOf)).toBe("");
    expect(inputPreview(undefined, titleOf)).toBe("");
  });
});

describe("toolLabel", () => {
  test("folio tools read as a verb and a detail", () => {
    expect(toolLabel(card({ folio_tool: "read_page", input: { page_id: 7 } }), titleOf)).toBe("Read page · Statistics notes");
    expect(toolLabel(card({ folio_tool: "list_spaces", input: {} }), titleOf)).toBe("Listed spaces");
    expect(toolLabel(card({ folio_tool: "list_trash", input: { space_id: 1 } }), titleOf)).toBe("Checked trash");
    expect(toolLabel(card({ folio_tool: "create_file", input: { space_id: 1, name: "notes.md" } }), titleOf)).toBe("Created file · notes.md");
    expect(toolLabel(card({ folio_tool: "duplicate_node", input: { node_id: 7 } }), titleOf)).toBe("Duplicated · Statistics notes");
    expect(toolLabel(card({ folio_tool: "restore_node", input: { node_id: 7 } }), titleOf)).toBe("Restored from trash · Statistics notes");
    expect(toolLabel(card({ folio_tool: "move_node", input: { node_id: 7, parent_id: null } }), titleOf)).toBe("Moved · Statistics notes → Top level");
    expect(toolLabel(card({ folio_tool: "set_task", title: "set task" }), titleOf)).toBe("Set task");
  });

  test("other tools keep the agent's title", () => {
    expect(toolLabel(card({ title: "WebSearch" }), titleOf)).toBe("WebSearch");
  });
});

describe("changedLines", () => {
  test("splits the summary from the numbered lines", () => {
    const output = 'edit_lines: page 4 "P" lines 2-2 became lines 2-2; now 2 lines; revision r1\n     2\tB\n';
    expect(changedLines(output)).toEqual({ summary: 'page 4 "P" lines 2-2 became lines 2-2; now 2 lines', lines: "     2\tB" });
    const editPageOut = 'Edited page 4 "P".\nedit_page: page 4 "P" lines 1-1 became lines 1-1; now 2 lines; revision r2\n     1\tA\n';
    expect(changedLines(editPageOut)).toEqual({ summary: 'page 4 "P" lines 1-1 became lines 1-1; now 2 lines', lines: "     1\tA" });
  });

  test("other output has no changed lines", () => {
    expect(changedLines("Created page 4")).toBeNull();
    expect(changedLines(undefined)).toBeNull();
  });
});

describe("page property tools", () => {
  test("read as a verb and a page", () => {
    expect(toolLabel(card({ folio_tool: "set_properties", input: { page_id: 7, status: "done" } }), titleOf)).toBe("Set properties · Statistics notes");
    expect(toolLabel(card({ folio_tool: "list_tags", input: {} }), titleOf)).toBe("Listed tags");
    expect(toolLabel(card({ folio_tool: "find_pages", input: { tag: "work" } }), titleOf)).toBe("Found pages");
  });

  test("only setting properties counts as a write", () => {
    expect(isNotesWriteDone(card({ folio_tool: "set_properties" }))).toBe(true);
    expect(isNotesWriteDone(card({ folio_tool: "list_tags" }))).toBe(false);
    expect(isNotesWriteDone(card({ folio_tool: "find_pages" }))).toBe(false);
  });
});

describe("isNotesWriteDone", () => {
  test("only completed folio write tools count", () => {
    expect(isNotesWriteDone(card({ folio_tool: "edit_lines" }))).toBe(true);
    expect(isNotesWriteDone(card({ folio_tool: "duplicate_node" }))).toBe(true);
    expect(isNotesWriteDone(card({ folio_tool: "restore_node" }))).toBe(true);
    expect(isNotesWriteDone(card({ folio_tool: "list_trash" }))).toBe(false);
    expect(isNotesWriteDone(card({ folio_tool: "edit_lines", status: "running" }))).toBe(false);
    expect(isNotesWriteDone(card({ folio_tool: "read_page" }))).toBe(false);
    expect(isNotesWriteDone(card({}))).toBe(false);
  });
});

describe("labels", () => {
  test("worked time and steps", () => {
    expect(workedLabel(21, 4)).toBe("Worked 21s · 4 steps");
    expect(workedLabel(75, 1)).toBe("Worked 1m 15s · 1 step");
    expect(workedLabel(3, 0)).toBe("Worked 3s");
  });

  test("turn end says how it ended", () => {
    expect(endLabel({ status: "completed", seconds: 3, steps: 0 })).toBe("Worked 3s");
    expect(endLabel({ status: "cancelled", seconds: 3, steps: 0 })).toBe("Stopped · Worked 3s");
    expect(endLabel({ status: "max_tokens", seconds: 3, steps: 0 })).toBe("Hit the length limit · Worked 3s");
    expect(endLabel(undefined)).toBe("");
  });
});

describe("database tools", () => {
  test("read as plain words and name the database or row", () => {
    expect(toolLabel(card({ folio_tool: "read_database", input: { database_id: 7 } }), titleOf)).toBe("Read database · Statistics notes");
    expect(toolLabel(card({ folio_tool: "add_database_row", input: { database_id: 7, title: "Ship" } }), titleOf)).toBe("Added row · Ship");
    expect(toolLabel(card({ folio_tool: "set_row_values", input: { page_id: 7 } }), titleOf)).toBe("Updated row · Statistics notes");
    expect(toolLabel(card({ folio_tool: "delete_database_field", input: { database_id: 7, field: "Priority" } }), titleOf)).toBe("Deleted field · Statistics notes");
  });

  test("every database write counts as a write", () => {
    for (const tool of ["create_database", "add_database_row", "set_row_values", "add_database_field", "update_database_field", "delete_database_field", "add_database_view"]) {
      expect(isNotesWriteDone(card({ folio_tool: tool }))).toBe(true);
    }
    expect(isNotesWriteDone(card({ folio_tool: "read_database" }))).toBe(false);
  });
});
