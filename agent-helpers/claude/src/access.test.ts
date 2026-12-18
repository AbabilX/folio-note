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

  test("cairn reads are allowed in every mode", () => {
    for (const mode of ["auto", "manual", "accept_edits", "plan", "bypass"] as const) {
      expect(decideTool(mode, "mcp__cairn__read_page", {})).toBe("allow");
    }
  });

  test("cairn writes follow the mode", () => {
    expect(decideTool("manual", "mcp__cairn__update_page", {})).toBe("ask");
    expect(decideTool("accept_edits", "mcp__cairn__trash_node", {})).toBe("allow");
    expect(decideTool("auto", "mcp__cairn__create_page", {})).toBe("allow");
    expect(decideTool("plan", "mcp__cairn__create_page", {})).toEqual({ deny: PLAN_REASON });
    expect(decideTool("bypass", "mcp__cairn__attach_file", {})).toBe("allow");
    expect(decideTool("accept_edits", "mcp__cairn__attach_file", {})).toBe("ask");
    expect(decideTool("auto", "mcp__cairn__batch", { calls: [{ tool: "create_folder" }, { tool: "trash_node" }] })).toBe("allow");
    expect(decideTool("auto", "mcp__cairn__batch", { calls: [{ tool: "attach_file" }] })).toBe("ask");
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
