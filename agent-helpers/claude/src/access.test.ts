import { describe, expect, test } from "bun:test";
import { AUTO_BLOCKED_REASON, PLAN_REASON, accessModeOf, decideTool, sdkModeOf } from "./access";

describe("access modes", () => {
  test("every Folio Note mode maps to the SDK's own permission mode", () => {
    expect(sdkModeOf("auto")).toBe("auto");
    expect(sdkModeOf("manual")).toBe("default");
    expect(sdkModeOf("accept_edits")).toBe("acceptEdits");
    expect(sdkModeOf("plan")).toBe("plan");
    expect(sdkModeOf("bypass")).toBe("bypassPermissions");
    expect(accessModeOf("acceptEdits")).toBe("accept_edits");
    expect(accessModeOf("default")).toBe("manual");
    expect(accessModeOf("dontAsk")).toBeUndefined();
  });

  test("folio reads are allowed in every mode", () => {
    for (const mode of ["auto", "manual", "accept_edits", "plan", "bypass"] as const) {
      expect(decideTool(mode, "mcp__folio__read_page", {})).toBe("allow");
    }
  });

  test("plan and manual mode let the newer folio reads through", () => {
    for (const tool of ["list_tasks", "backlinks", "recent_pages", "read_attachment", "list_tags", "find_pages"]) {
      expect(decideTool("plan", `mcp__folio__${tool}`, {})).toBe("allow");
      expect(decideTool("manual", `mcp__folio__${tool}`, {})).toBe("allow");
    }
    expect(decideTool("plan", "mcp__folio__set_icon", {})).toEqual({ deny: PLAN_REASON });
  });

  test("folio writes follow the mode", () => {
    expect(decideTool("manual", "mcp__folio__update_page", {})).toBe("ask");
    expect(decideTool("accept_edits", "mcp__folio__trash_node", {})).toBe("allow");
    expect(decideTool("auto", "mcp__folio__create_page", {})).toBe("allow");
    expect(decideTool("plan", "mcp__folio__create_page", {})).toEqual({ deny: PLAN_REASON });
    expect(decideTool("bypass", "mcp__folio__attach_file", {})).toBe("allow");
    expect(decideTool("accept_edits", "mcp__folio__attach_file", {})).toBe("ask");
    expect(decideTool("auto", "mcp__folio__batch", { calls: [{ tool: "create_folder" }, { tool: "trash_node" }] })).toBe("allow");
    expect(decideTool("auto", "mcp__folio__batch", { calls: [{ tool: "attach_file" }] })).toBe("ask");
  });

  test("database tools follow the mode and deleting a field always asks", () => {
    expect(decideTool("plan", "mcp__folio__read_database", {})).toBe("allow");
    expect(decideTool("auto", "mcp__folio__set_row_values", {})).toBe("allow");
    expect(decideTool("auto", "mcp__folio__delete_database_field", {})).toBe("ask");
    expect(decideTool("accept_edits", "mcp__folio__batch", { calls: [{ tool: "delete_database_field" }] })).toBe("ask");
  });

  test("tools from an old cairn registration count as notes tools", () => {
    expect(decideTool("auto", "mcp__cairn__read_page", {})).toBe("allow");
    expect(decideTool("plan", "mcp__cairn__create_page", {})).toEqual({ deny: PLAN_REASON });
    expect(decideTool("auto", "mcp__portfolio__read_page", {})).toBe("ask");
    expect(decideTool("auto", "mcp__xcairn__read_page", {})).toBe("ask");
  });

  test("other tools follow the mode", () => {
    expect(decideTool("manual", "Bash", { command: "ls" })).toBe("ask");
    expect(decideTool("accept_edits", "Edit", { file_path: "/w/a.md" })).toBe("allow");
    expect(decideTool("accept_edits", "Bash", {})).toBe("ask");
    expect(decideTool("auto", "Bash", {})).toEqual({ deny: AUTO_BLOCKED_REASON });
    expect(decideTool("auto", "WebFetch", {})).toEqual({ deny: AUTO_BLOCKED_REASON });
    expect(decideTool("auto", "Write", {})).toEqual({ deny: AUTO_BLOCKED_REASON });
    expect(decideTool("auto", "Grep", {})).toBe("allow");
    expect(decideTool("auto", "mcp__other__thing", {})).toBe("ask");
    expect(decideTool("plan", "Read", {})).toBe("allow");
    expect(decideTool("plan", "Edit", {})).toEqual({ deny: PLAN_REASON });
    expect(decideTool("plan", "Bash", {})).toEqual({ deny: PLAN_REASON });
    expect(decideTool("plan", "ExitPlanMode", {})).toBe("ask");
    expect(decideTool("bypass", "Bash", {})).toBe("allow");
  });
});
