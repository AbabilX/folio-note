import { describe, expect, test } from "bun:test";
import { PLAN_REASON } from "./access";
import { hookVerdict } from "./guard";

const none = new Set<string>();

describe("the PreToolUse guard is Folio Note's final word", () => {
  test("plan mode denies every write: notes, file edits and shell", () => {
    for (const tool of ["mcp__folio__insert_lines", "mcp__folio__set_icon", "mcp__folio__pin_node", "Edit", "Write", "MultiEdit", "NotebookEdit", "Bash"]) {
      expect(hookVerdict("plan", tool, {}, none)).toEqual({ deny: PLAN_REASON });
    }
  });

  test("plan mode still lets the agent read", () => {
    expect(hookVerdict("plan", "mcp__folio__read_page", {}, none)).toBe("allow");
    expect(hookVerdict("plan", "Read", {}, none)).toBe("allow");
  });

  test("leaving plan mode and questions always go to the user, never to stored rules", () => {
    for (const mode of ["plan", "manual", "auto", "accept_edits"] as const) {
      expect(hookVerdict(mode, "ExitPlanMode", {}, none)).toBe("ask");
      expect(hookVerdict(mode, "AskUserQuestion", {}, none)).toBe("ask");
    }
  });

  test("manual mode forces a prompt for changes even when Claude Code has an allow rule", () => {
    expect(hookVerdict("manual", "mcp__folio__insert_lines", {}, none)).toBe("ask");
    expect(hookVerdict("manual", "mcp__folio__create_folder", {}, none)).toBe("ask");
    expect(hookVerdict("manual", "Bash", { command: "ls" }, none)).toBe("ask");
    expect(hookVerdict("manual", "Edit", {}, none)).toBe("ask");
  });

  test("manual mode leaves harmless tools to Claude Code", () => {
    expect(hookVerdict("manual", "TodoWrite", {}, none)).toBe("defer");
    expect(hookVerdict("manual", "Read", {}, none)).toBe("defer");
  });

  test("a tool the user chose to always allow in this chat passes in manual, never in plan", () => {
    const allowed = new Set(["mcp__folio__insert_lines"]);
    expect(hookVerdict("manual", "mcp__folio__insert_lines", {}, allowed)).toBe("allow");
    expect(hookVerdict("plan", "mcp__folio__insert_lines", {}, allowed)).toEqual({ deny: PLAN_REASON });
  });

  test("bypass allows everything except that leaving plan still asks", () => {
    expect(hookVerdict("bypass", "Bash", {}, none)).toBe("allow");
  });
});
