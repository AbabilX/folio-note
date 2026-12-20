import { describe, expect, test } from "bun:test";
import type { AgentChange, PageVersion } from "../../../lib/types";
import { beforeVersionCandidates, bodyOf, pickTurnBodies } from "./review-source";

function change(id: number, tool: string, before: string, after: string): AgentChange {
  return { id, node_id: 5, tool, before, after, created_at: id * 10 };
}

describe("bodyOf", () => {
  test("unwraps created page snapshots", () => {
    expect(bodyOf("create_page", JSON.stringify({ node: {}, content: "BODY" }))).toBe("BODY");
    expect(bodyOf("edit_lines", "RAW")).toBe("RAW");
    expect(bodyOf("create_page", "")).toBe("");
  });
});

describe("pickTurnBodies", () => {
  const newestFirst = [
    change(4, "edit_lines", "B2", "B3"),
    change(3, "rename_node", "{}", "{}"),
    change(2, "insert_lines", "B1", "B2"),
    change(1, "update_page", "B0", "B1"),
  ];

  test("takes the oldest before and newest after of this turn", () => {
    expect(pickTurnBodies(newestFirst, ["insert_lines", "rename_node", "edit_lines"])).toEqual({
      before: "B1",
      after: "B3",
      firstAt: 20,
      lastAt: 40,
    });
  });

  test("skips turn steps that wrote nothing", () => {
    expect(pickTurnBodies(newestFirst, ["edit_page", "insert_lines", "edit_lines"])?.before).toBe("B1");
  });

  test("a created page starts empty", () => {
    const created = [change(7, "create_page", "", JSON.stringify({ node: {}, content: "NEW" }))];
    expect(pickTurnBodies(created, ["create_page"])).toEqual({ before: "", after: "NEW", firstAt: 70, lastAt: 70 });
  });

  test("null when nothing matches", () => {
    expect(pickTurnBodies(newestFirst, ["set_task"])).toBeNull();
    expect(pickTurnBodies([], ["edit_lines"])).toBeNull();
  });
});

describe("beforeVersionCandidates", () => {
  test("newest versions saved at or before the first write", () => {
    const versions: PageVersion[] = [30, 20, 19, 10, 5].map((at, index) => ({
      id: index + 1,
      page_id: 5,
      title: "",
      source: "you",
      created_at: at,
    }));
    expect(beforeVersionCandidates(versions, 20)).toEqual([2, 3, 4]);
  });
});
