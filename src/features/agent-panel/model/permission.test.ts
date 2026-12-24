import { describe, expect, test } from "bun:test";
import type { PermissionRequest } from "./agent-types";
import { permissionCard } from "./permission";

const titleOf = (id: number) => (id === 7 ? "Groceries" : undefined);

const request: PermissionRequest = {
  request_id: "p1",
  tool: { id: "t", title: "edit lines", kind: "edit", status: "pending", input: { page_id: 7, start_line: 2, end_line: 4 }, folio_tool: "edit_lines" },
  options: [
    { id: "a", name: "Allow once", kind: "allow_once" },
    { id: "b", name: "Always allow", kind: "allow_always" },
    { id: "c", name: "Deny", kind: "reject_once" },
  ],
};

describe("permissionCard", () => {
  test("shows the tool, what it touches and the agent's own buttons", () => {
    expect(permissionCard(request, "", titleOf)).toEqual({
      title: "Edit lines · Groceries",
      preview: "lines 2–4",
      changes: [],
      more: 0,
      buttons: [
        { id: "a", name: "Allow once", tone: "allow" },
        { id: "b", name: "Always allow", tone: "allow" },
        { id: "c", name: "Deny", tone: "deny" },
      ],
      result: "",
    });
  });

  test("an answered request says what was chosen and has no buttons", () => {
    expect(permissionCard(request, "c", titleOf)).toMatchObject({ buttons: [], result: "Deny" });
    expect(permissionCard(request, "withdrawn", titleOf)).toMatchObject({ buttons: [], result: "No longer needed" });
  });

  test("a tool without readable input falls back to short readable text", () => {
    const other = { ...request, tool: { ...request.tool, folio_tool: undefined, title: "Bash", input: { x: "y".repeat(200) } } };
    const card = permissionCard(other, "", titleOf);
    expect(card.title).toBe("Bash");
    expect(card.preview).toMatch(/^X: y+…$/);
    expect(card.preview.length).toBeLessThanOrEqual(130);
  });
});
