import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import type { ThreadMessage } from "./types";
import { collectEditedPages, editCardFor } from "./edit-card";

const titleOf = (id: number) => (id === 4 ? "Roadmap" : undefined);

function tool(change: Partial<ToolCard>): ToolCard {
  return { id: "t1", title: "Edit", kind: "edit", status: "completed", ...change };
}

describe("editCardFor", () => {
  test("parses edit_lines output into line numbers and added/removed counts", () => {
    const card = editCardFor(
      tool({
        folio_tool: "edit_lines",
        input: { page_id: 4, start_line: 2, end_line: 2 },
        output: 'edit_lines: page 4 "Roadmap" lines 2-2 became lines 2-3; now 5 lines; revision r1\n     2\tAlpha\n     3\tBeta\n',
      }),
      titleOf,
    );
    expect(card).toEqual({
      pageId: 4,
      title: "Roadmap",
      kind: "page",
      created: false,
      added: 2,
      removed: 1,
      lines: [
        { number: "2", sign: "+", text: "Alpha" },
        { number: "3", sign: "+", text: "Beta" },
      ],
      moreCount: 0,
    });
  });

  test("parses edit_page output prefixed with Edited line", () => {
    const card = editCardFor(
      tool({
        folio_tool: "edit_page",
        input: { page_id: 4, find: "old", replace: "new" },
        output: 'Edited page 4 "Roadmap".\nedit_page: page 4 "Roadmap" lines 1-1 became lines 1-1; now 3 lines; revision r2\n     1\t# New\n',
      }),
      titleOf,
    );
    expect(card?.added).toBe(1);
    expect(card?.removed).toBe(1);
    expect(card?.lines[0]).toEqual({ number: "1", sign: "+", text: "# New" });
  });

  test("parses create_page with markdown lines and created flag", () => {
    const card = editCardFor(
      tool({
        folio_tool: "create_page",
        input: { title: "Launch Plan", markdown: "# Launch\n- Step 1\n- Step 2" },
        output: 'Created page 12 "Launch Plan" in space 1.',
      }),
      titleOf,
    );
    expect(card).toMatchObject({ pageId: 12, title: "Launch Plan", created: true, added: 3, removed: 0 });
    expect(card?.lines.length).toBe(3);
  });

  test("ignores read tools and non-folio tools", () => {
    expect(editCardFor(tool({ folio_tool: "read_page", kind: "read" }), titleOf)).toBeNull();
    expect(editCardFor(tool({ title: "Bash" }), titleOf)).toBeNull();
  });
});

describe("collectEditedPages", () => {
  test("aggregates edited pages from the latest agent reply", () => {
    const messages: ThreadMessage[] = [
      { role: "user", id: "u1", text: "edit", context: [] },
      {
        role: "agent",
        id: "a1",
        running: false,
        parts: [
          {
            type: "tool",
            tool: tool({
              id: "1",
              folio_tool: "edit_lines",
              input: { page_id: 4 },
              output: 'edit_lines: page 4 "Roadmap" lines 2-2 became lines 2-3; now 5 lines; revision r1\n     2\tA\n     3\tB\n',
            }),
          },
          {
            type: "tool",
            tool: tool({
              id: "2",
              folio_tool: "insert_lines",
              input: { page_id: 4 },
              output: 'insert_lines: page 4 "Roadmap" nothing at line 4 became lines 4-4; now 6 lines; revision r2\n     4\tC\n',
            }),
          },
        ],
      },
    ];
    expect(collectEditedPages(messages, titleOf)).toEqual({
      replyId: "a1",
      pages: [{ pageId: 4, title: "Roadmap", created: false, added: 3, removed: 1 }],
    });
  });
});
