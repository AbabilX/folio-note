import { describe, expect, test } from "bun:test";
import type { ToolCard } from "./agent-types";
import type { ReplyPart } from "./types";
import { exploredSummary, groupReplyParts } from "./work-groups";

function toolPart(id: string, folio_tool: string, status: ToolCard["status"] = "completed", kind = "read"): ReplyPart {
  return { type: "tool", tool: { id, title: folio_tool, kind, status, folio_tool } };
}

describe("exploredSummary", () => {
  test("counts pages, files, searches, and spaces cleanly", () => {
    expect(
      exploredSummary([
        { id: "1", title: "read", kind: "read", status: "completed", folio_tool: "read_page" },
        { id: "2", title: "read", kind: "read", status: "completed", folio_tool: "read_page" },
        { id: "3", title: "search", kind: "search", status: "completed", folio_tool: "search" },
      ]),
    ).toBe("Explored 2 pages, 1 search");
    expect(
      exploredSummary([
        { id: "1", title: "list", kind: "read", status: "completed", folio_tool: "list_spaces" },
        { id: "2", title: "tree", kind: "read", status: "completed", folio_tool: "list_tree" },
        { id: "3", title: "trash", kind: "read", status: "completed", folio_tool: "list_trash" },
      ]),
    ).toBe("Explored 3 lists");
  });

  test("handles running state with present participle", () => {
    expect(
      exploredSummary([{ id: "1", title: "read", kind: "read", status: "running", folio_tool: "read_page" }]),
    ).toBe("Exploring 1 page…");
  });
});

describe("groupReplyParts", () => {
  test("collapses consecutive read and search tools into one explored group", () => {
    const parts: ReplyPart[] = [
      { type: "thought", itemId: "t1", text: "hmm" },
      toolPart("1", "read_page"),
      toolPart("2", "search", "completed", "search"),
      { type: "text", itemId: "m1", text: "Done." },
    ];
    const grouped = groupReplyParts(parts);
    expect(grouped.map((entry) => entry.kind)).toEqual(["part", "explored", "part"]);
    if (grouped[1].kind === "explored") {
      expect(grouped[1].tools.map((tool) => tool.id)).toEqual(["1", "2"]);
      expect(grouped[1].label).toBe("Explored 1 page, 1 search");
    }
  });

  test("keeps write tools and failed read tools ungrouped", () => {
    const parts: ReplyPart[] = [
      toolPart("1", "read_page"),
      toolPart("2", "edit_page", "completed", "edit"),
      toolPart("3", "read_page", "failed"),
    ];
    const grouped = groupReplyParts(parts);
    expect(grouped.map((entry) => entry.kind)).toEqual(["explored", "part", "part"]);
  });

  test("hides legacy failed AskUserQuestion rows from saved threads", () => {
    const parts: ReplyPart[] = [
      { type: "thought", itemId: "t1", text: "thinking" },
      {
        type: "tool",
        tool: {
          id: "q-old",
          title: "AskUserQuestion",
          kind: "other",
          status: "failed",
          output: "Folio Note cannot show question forms. Ask the user in plain text in your reply instead.",
        },
      },
      { type: "text", itemId: "m1", text: "Reply A or B" },
    ];
    const grouped = groupReplyParts(parts);
    expect(grouped).toHaveLength(2);
    expect(grouped.every((entry) => entry.kind === "part" && entry.part.type !== "tool")).toBe(true);
  });
});
