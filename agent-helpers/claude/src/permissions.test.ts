import { describe, expect, test } from "bun:test";
import { ASK_IN_CHAT, WRITES_OFF, answer, canUseTool, decisionFor, isAutoSafeCairnCall, writeDenied, writeGuard } from "./permissions";
import { state } from "./state";

const lines: string[] = [];
process.stdout.write = ((text: string) => (lines.push(text), true)) as never;
const events = () => lines.map((line) => JSON.parse(line));
const signal = new AbortController().signal;

describe("notes switch", () => {
  test("cairn writes are denied while the switch is off", async () => {
    state.allowWrites = false;
    state.writeTools = new Set(["mcp__cairn__edit_lines", "mcp__cairn__batch"]);
    expect(writeDenied("mcp__cairn__edit_lines")).toBe(true);
    expect(writeDenied("mcp__cairn__read_page")).toBe(false);
    const hook = await writeGuard({ hook_event_name: "PreToolUse", tool_name: "mcp__cairn__batch", tool_input: {}, tool_use_id: "h1" } as never, "h1", { signal });
    expect((hook as any).hookSpecificOutput.permissionDecision).toBe("deny");
    const result = await canUseTool("mcp__cairn__edit_lines", {}, { signal, toolUseID: "t1" } as never);
    expect(result).toEqual({ behavior: "deny", message: WRITES_OFF });
    expect(events().filter((event) => event.type === "permission_auto_denied").length).toBe(2);
    state.allowWrites = true;
    expect(await writeGuard({ hook_event_name: "PreToolUse", tool_name: "mcp__cairn__batch" } as never, "h2", { signal }) as unknown).toEqual({});
  });

  test("everything else asks the user and waits", async () => {
    lines.length = 0;
    const pending = canUseTool("Bash", { command: "ls" }, { signal, toolUseID: "t2", suggestions: [{}] } as never);
    const asked = events().find((event) => event.type === "permission_requested");
    expect(asked.request.request_id).toBe("t2");
    expect(asked.request.options.map((option: any) => option.id)).toEqual(["allow_once", "allow_always", "reject_once"]);
    answer("t2", "reject_once");
    expect((await pending)?.behavior).toBe("deny");
    expect(await canUseTool("AskUserQuestion", {}, { signal } as never) as unknown).toEqual({ behavior: "deny", message: ASK_IN_CHAT });
  });

  test("a withdrawn request is denied", async () => {
    const abort = new AbortController();
    const pending = canUseTool("Bash", {}, { signal: abort.signal, toolUseID: "t3" } as never);
    abort.abort();
    expect((await pending)?.behavior).toBe("deny");
    expect(decisionFor("allow_once", { a: 1 }, undefined)).toEqual({ behavior: "allow", updatedInput: { a: 1 } });
  });

  test("acceptEdits auto-approves safe cairn file changes but prompts for trash, attach, and unsafe batch", async () => {
    state.allowWrites = true;
    state.choices.mode = "acceptEdits";
    state.writeTools = new Set(["mcp__cairn__create_folder", "mcp__cairn__trash_node", "mcp__cairn__batch"]);
    expect(isAutoSafeCairnCall("mcp__cairn__create_folder", { title: "Work" })).toBe(true);
    expect(isAutoSafeCairnCall("mcp__cairn__rename_node", { node_id: 1, title: "X" })).toBe(true);
    expect(isAutoSafeCairnCall("mcp__cairn__trash_node", { node_id: 1 })).toBe(false);
    expect(isAutoSafeCairnCall("mcp__cairn__attach_file", { page_id: 1, path: "/a" })).toBe(false);
    expect(isAutoSafeCairnCall("mcp__cairn__batch", { calls: [{ tool: "create_folder" }, { tool: "move_node" }] })).toBe(true);
    expect(isAutoSafeCairnCall("mcp__cairn__batch", { calls: [{ tool: "create_folder" }, { tool: "trash_node" }] })).toBe(false);
    expect(isAutoSafeCairnCall("Bash", { command: "ls" })).toBe(false);

    lines.length = 0;
    const auto = await canUseTool("mcp__cairn__create_folder", { title: "Work" }, { signal, toolUseID: "t4" } as never);
    expect(auto).toEqual({ behavior: "allow", updatedInput: { title: "Work" } });
    expect(events().length).toBe(0);

    const trashPending = canUseTool("mcp__cairn__trash_node", { node_id: 1 }, { signal, toolUseID: "t5" } as never);
    expect(events().some((event) => event.type === "permission_requested" && event.request.request_id === "t5")).toBe(true);
    answer("t5", "reject_once");
    expect((await trashPending)?.behavior).toBe("deny");
    state.choices.mode = "default";
  });
});
