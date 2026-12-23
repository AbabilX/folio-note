import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import { collectTurnChanges } from "./changes-model";
import type { ThreadMessage } from "./types";

function agentReply(tools: ToolCard[], running = false): ThreadMessage[] {
  return [
    { role: "user", id: "u1", text: "organize", context: [] },
    { role: "agent", id: "a1", running, parts: tools.map((tool) => ({ type: "tool", tool })) },
  ];
}

const titleOf = (id: number) => (id === 5 ? "Notes" : undefined);

describe("collectTurnChanges", () => {
  test("collects folder creation, move, rename, trash, restore, duplicate, and page edits in reverse undo order", () => {
    const messages = agentReply([
      {
        id: "t1",
        title: "create folder",
        kind: "edit",
        status: "completed",
        folio_tool: "create_folder",
        input: { space_id: 1, title: "Archive" },
        output: 'Created folder 20 "Archive" in space 1.',
      },
      {
        id: "t2",
        title: "move node",
        kind: "move",
        status: "completed",
        folio_tool: "move_node",
        input: { node_id: 5, parent_id: 20 },
        output: 'Moved page 5 "Notes" inside 20 at position 0.',
      },
      {
        id: "t3",
        title: "rename node",
        kind: "edit",
        status: "completed",
        folio_tool: "rename_node",
        input: { node_id: 5, title: "2026 Notes" },
        output: 'Renamed page 5 to "2026 Notes".',
      },
    ]);

    const summary = collectTurnChanges(messages, titleOf);
    expect(summary).not.toBeNull();
    expect(summary?.items.map((item) => [item.nodeId, item.kind, item.action, item.title])).toEqual([
      [20, "folder", "created", "Archive"],
      [5, "page", "renamed", "2026 Notes"],
    ]);
    expect(summary?.undoSteps.map((step) => [step.nodeId, step.action])).toEqual([
      [5, "renamed"],
      [5, "moved"],
      [20, "created"],
    ]);
  });

  test("handles trash, restore, duplicate, file writes, and cross-space moves", () => {
    const messages = agentReply([
      {
        id: "t1",
        title: "duplicate",
        kind: "edit",
        status: "completed",
        folio_tool: "duplicate_node",
        input: { node_id: 5 },
        output: 'Duplicated page 5 as page 21 "Notes (copy)".',
      },
      {
        id: "t2",
        title: "trash",
        kind: "delete",
        status: "completed",
        folio_tool: "trash_node",
        input: { node_id: 5 },
        output: 'Moved page 5 "Notes" to Trash. Nothing was deleted.',
      },
      {
        id: "t3",
        title: "restore",
        kind: "edit",
        status: "completed",
        folio_tool: "restore_node",
        input: { node_id: 8 },
        output: 'Restored file 8 "todo.md" at the top level.',
      },
      {
        id: "t4",
        title: "move",
        kind: "move",
        status: "completed",
        folio_tool: "move_node",
        input: { node_id: 8, parent_id: null, space_id: 2 },
        output: 'Moved file 8 "todo.md" to space 2 to the top level at position 0.',
      },
    ]);

    const summary = collectTurnChanges(messages, titleOf);
    expect(summary?.items.map((item) => [item.nodeId, item.kind, item.action, item.spaceId ?? null])).toEqual([
      [21, "page", "created", null],
      [5, "page", "trashed", null],
      [8, "file", "moved", 2],
    ]);
    expect(summary?.undoSteps.map((step) => [step.nodeId, step.action])).toEqual([
      [8, "moved"],
      [8, "restored"],
      [5, "trashed"],
      [21, "created"],
    ]);
  });

  test("returns null while running or when only read tools ran", () => {
    expect(collectTurnChanges(agentReply([{ id: "t1", title: "r", kind: "read", status: "completed", folio_tool: "read_page" }]), titleOf)).toBeNull();
    expect(
      collectTurnChanges(
        agentReply([{ id: "t1", title: "c", kind: "edit", status: "completed", folio_tool: "create_folder", output: 'Created folder 2 "X" in space 1.' }], true),
        titleOf,
      ),
    ).toBeNull();
  });

  test("a page made from a template counts as created, so Undo can trash it", () => {
    const tool: ToolCard = {
      id: "t1",
      title: "create from template",
      kind: "edit",
      status: "completed",
      folio_tool: "create_from_template",
      input: { template_id: 3 },
      output: 'Created page 31 "Standup" from template "Meeting notes" in space 1.',
    };
    const summary = collectTurnChanges(agentReply([tool]), titleOf);
    expect(summary?.items).toMatchObject([{ nodeId: 31, kind: "page", action: "created", title: "Standup" }]);
  });

  test("keeps the tools that touched each item, oldest first", () => {
    const edit = (id: string, tool: string): ToolCard => ({
      id,
      title: tool,
      kind: "edit",
      status: "completed",
      folio_tool: tool,
      input: { page_id: 5 },
      output: 'Edited page 5 "Notes".',
    });
    const summary = collectTurnChanges(agentReply([edit("t1", "insert_lines"), edit("t2", "edit_lines")]), titleOf);
    expect(summary?.items[0].tools).toEqual(["insert_lines", "edit_lines"]);
  });

  test("icon changes and Essentials pins are listed so they can be reverted", () => {
    const tool = (id: string, name: string, output: string): ToolCard => ({ id, title: name, kind: "edit", status: "completed", folio_tool: name, input: { node_id: 5 }, output });
    const summary = collectTurnChanges(
      agentReply([
        tool("t1", "set_icon", 'Icon of page 5 "Notes" is now hi:Rocket01:purple.'),
        tool("t2", "pin_node", 'Pinned page 5 "Notes" to Essentials (1 of 12 used).'),
        tool("t3", "unpin_node", 'Removed page 6 "Old" from Essentials.'),
      ]),
      titleOf,
    );
    expect(summary?.undoSteps.map((step) => [step.nodeId, step.action])).toEqual([
      [5, "unpinned"],
      [5, "pinned"],
      [5, "icon"],
    ]);
    expect(summary?.items).toMatchObject([{ nodeId: 5, action: "unpinned" }]);
  });
});

describe("database changes", () => {
  test("a new database and a new row can be undone as created pages", () => {
    const tool = (id: string, folio_tool: string, input: unknown, output: string): ToolCard => ({ id, title: folio_tool, kind: "edit", status: "completed", folio_tool, input, output });
    const summary = collectTurnChanges(
      agentReply([
        tool("1", "create_database", { space_id: 1, title: "Tracker" }, 'Created page 30 "Tracker", a database in space 1.'),
        tool("2", "add_database_row", { database_id: 30, title: "Ship" }, 'Created page 31 "Ship" as a row of database 30.'),
      ]),
      titleOf,
    );
    expect(summary?.items.map((item) => [item.nodeId, item.action])).toEqual([[30, "created"], [31, "created"]]);
  });
});
