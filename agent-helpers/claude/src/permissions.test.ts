import { describe, expect, test } from "bun:test";
import { AUTO_BLOCKED_REASON, PLAN_REASON } from "./access";
import { answer, canUseTool, decisionFor, writeGuard } from "./permissions";
import { BAD_QUESTION } from "./question";
import { state } from "./state";

const lines: string[] = [];
process.stdout.write = ((text: string) => (lines.push(text), true)) as never;
const events = () => lines.map((line) => JSON.parse(line));
const signal = new AbortController().signal;
const hookInput = (tool: string, input: unknown = {}) => ({ hook_event_name: "PreToolUse", tool_name: tool, tool_input: input, tool_use_id: "h" }) as never;

describe("permissions follow the access mode", () => {
  test("plan mode denies folio writes in the hook and in canUseTool", async () => {
    lines.length = 0;
    state.accessMode = "plan";
    const hook = await writeGuard(hookInput("mcp__folio__batch"), "h1", { signal });
    expect((hook as any).hookSpecificOutput.permissionDecision).toBe("deny");
    const read = await writeGuard(hookInput("mcp__folio__read_page"), "h2", { signal });
    expect((read as any).hookSpecificOutput.permissionDecision).toBe("allow");
    const result = await canUseTool("mcp__folio__edit_lines", {}, { signal, toolUseID: "t1" } as never);
    expect(result).toEqual({ behavior: "deny", message: PLAN_REASON });
    expect(events().filter((event) => event.type === "permission_auto_denied").length).toBe(2);
  });

  test("accept edits and auto let folio writes through the hook", async () => {
    state.accessMode = "accept_edits";
    const hook = await writeGuard(hookInput("mcp__folio__trash_node", { node_id: 1 }), "h3", { signal });
    expect((hook as any).hookSpecificOutput.permissionDecision).toBe("allow");
    state.accessMode = "auto";
    const allowed = await canUseTool("mcp__folio__create_folder", { title: "Work" }, { signal, toolUseID: "t4" } as never);
    expect(allowed).toEqual({ behavior: "allow", updatedInput: { title: "Work" } });
    state.accessMode = "manual";
    const forced = await writeGuard(hookInput("mcp__folio__trash_node"), "h4", { signal });
    expect((forced as any).hookSpecificOutput.permissionDecision).toBe("ask");
  });

  test("auto blocks commands without asking", async () => {
    lines.length = 0;
    state.accessMode = "auto";
    const result = await canUseTool("Bash", { command: "rm -rf /" }, { signal, toolUseID: "t5" } as never);
    expect(result).toEqual({ behavior: "deny", message: AUTO_BLOCKED_REASON });
    expect(events().some((event) => event.type === "permission_requested")).toBe(false);
    state.accessMode = "manual";
  });

  test("manual asks the user and waits", async () => {
    lines.length = 0;
    state.accessMode = "manual";
    const pending = canUseTool("Bash", { command: "ls" }, { signal, toolUseID: "t2", suggestions: [{}] } as never);
    const asked = events().find((event) => event.type === "permission_requested");
    expect(asked.request.request_id).toBe("t2");
    expect(asked.request.options.map((option: any) => option.id)).toEqual(["allow_once", "reject_once"]);
    answer("t2", "reject_once");
    expect((await pending)?.behavior).toBe("deny");
    expect(await canUseTool("AskUserQuestion", {}, { signal } as never) as unknown).toEqual({ behavior: "deny", message: BAD_QUESTION });
  });

  test("AskUserQuestion asks interactively and returns structured answers", async () => {
    lines.length = 0;
    state.accessMode = "auto";
    const input = {
      questions: [
        {
          header: "Approach",
          question: "How should I translate the Bangla notes?",
          options: [
            { label: "Keep originals", description: "Copy folder first" },
            { label: "Overwrite in place", description: "Replace directly" },
          ],
          multiSelect: false,
        },
      ],
    };
    const pending = canUseTool("AskUserQuestion", input, { signal, toolUseID: "q1" } as never);
    const asked = events().find((event) => event.type === "permission_requested");
    expect(asked.request.request_id).toBe("q1");
    expect(asked.request.tool.title).toBe("AskUserQuestion");
    answer("q1", JSON.stringify({ answers: { "How should I translate the Bangla notes?": "Keep originals" } }));
    expect(await pending).toEqual({
      behavior: "allow",
      updatedInput: { ...input, answers: { "How should I translate the Bangla notes?": "Keep originals" } },
    });

    const skipped = canUseTool("AskUserQuestion", input, { signal, toolUseID: "q2" } as never);
    answer("q2", "reject_once");
    expect(await skipped).toEqual({ behavior: "deny", message: "The user skipped this question." });

    const invalid = canUseTool("AskUserQuestion", input, { signal, toolUseID: "q3" } as never);
    answer("q3", "not-json");
    expect((await invalid)?.behavior).toBe("deny");
    state.accessMode = "manual";
  });

  test("bypass allows anything", async () => {
    state.accessMode = "bypass";
    expect((await canUseTool("Bash", { command: "ls" }, { signal, toolUseID: "t6" } as never))?.behavior).toBe("allow");
    state.accessMode = "manual";
  });

  test("leaving plan mode waits for the user's click and switches to the mode they pick", async () => {
    lines.length = 0;
    state.accessMode = "plan";
    state.modeBeforePlan = "accept_edits";
    const pending = canUseTool("ExitPlanMode", { plan: "1. edit" }, { signal, toolUseID: "t7" } as never);
    const asked = events().find((event) => event.type === "permission_requested");
    expect(asked.request.options[0].id).toBe("approve:accept_edits");
    expect(state.accessMode as string).toBe("plan");
    answer("t7", "approve:manual");
    const result: any = await pending;
    expect(result.behavior).toBe("allow");
    expect(result.updatedPermissions).toEqual([{ type: "setMode", mode: "default", destination: "session" }]);
    expect(state.accessMode as string).toBe("manual");
    expect(events().some((event) => event.type === "session_updated" && event.session.access_mode === "manual")).toBe(true);
  });

  test("keep planning stays in plan mode", async () => {
    state.accessMode = "plan";
    const pending = canUseTool("ExitPlanMode", { plan: "x" }, { signal, toolUseID: "t8" } as never);
    answer("t8", "keep_planning");
    expect((await pending)?.behavior).toBe("deny");
    expect(state.accessMode as string).toBe("plan");
    const forged = canUseTool("ExitPlanMode", { plan: "x" }, { signal, toolUseID: "t9" } as never);
    answer("t9", "allow_once");
    expect((await forged)?.behavior).toBe("deny");
    expect(state.accessMode as string).toBe("plan");
    state.accessMode = "manual";
  });

  test("always allow is remembered for this chat only and never written to Claude Code settings", async () => {
    lines.length = 0;
    state.accessMode = "manual";
    state.alwaysAllowed.clear();
    const pending = canUseTool("mcp__folio__insert_lines", { a: 1 }, { signal, toolUseID: "t10", suggestions: [{ type: "addRules", destination: "userSettings" }] } as never);
    const offered = events().find((event) => event.type === "permission_requested");
    expect(offered.request.options.map((option: any) => option.id)).toEqual(["allow_once", "allow_always", "reject_once"]);
    answer("t10", "allow_always");
    const result: any = await pending;
    expect(result).toEqual({ behavior: "allow", updatedInput: { a: 1 } });
    expect([...state.alwaysAllowed]).toEqual(["mcp__folio__insert_lines"]);
    expect(events().some((event) => event.type === "session_updated" && event.session.always_allowed?.includes("mcp__folio__insert_lines"))).toBe(true);
    expect(await canUseTool("mcp__folio__insert_lines", {}, { signal, toolUseID: "t11" } as never)).toEqual({ behavior: "allow", updatedInput: {} });
    state.alwaysAllowed.clear();
  });

  test("a withdrawn request is denied", async () => {
    const abort = new AbortController();
    const pending = canUseTool("Bash", {}, { signal: abort.signal, toolUseID: "t3" } as never);
    abort.abort();
    expect((await pending)?.behavior).toBe("deny");
    expect(decisionFor("allow_once", { a: 1 })).toEqual({ behavior: "allow", updatedInput: { a: 1 } });
  });
});
