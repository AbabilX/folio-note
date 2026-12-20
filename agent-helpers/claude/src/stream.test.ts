import { describe, expect, test } from "bun:test";
import { state } from "./state";
import { readMessage } from "./stream";

describe("stream", () => {
  test("a turn maps to deltas, tool cards and its end", () => {
    state.turn = { started: Date.now(), steps: 0, interrupted: false };
    expect(readMessage({ type: "system", subtype: "init", session_id: "s1" } as never)).toEqual([{ type: "session_started", session_id: "s1" }]);
    readMessage({ type: "stream_event", event: { type: "message_start", message: { id: "m1" } } } as never);
    const delta = readMessage({ type: "stream_event", event: { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hi" } } } as never);
    expect(delta).toEqual([{ type: "message_delta", item_id: "m1:0", text: "Hi" }]);
    const assistant = readMessage({ type: "assistant", message: { id: "m1", content: [{ type: "text", text: "Hi" }, { type: "tool_use", id: "t1", name: "mcp__folio__read_page", input: { id: 3 } }] } } as never);
    expect(assistant.map((event) => event.type)).toEqual(["tool"]);
    expect((assistant[0] as any).tool).toMatchObject({ kind: "read", folio_tool: "read_page", status: "running" });
    const result = readMessage({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: [{ type: "text", text: "body" }] }] } } as never);
    expect((result[0] as any).tool).toMatchObject({ status: "completed", output: "body" });
    const end = readMessage({ type: "result", subtype: "success", usage: { input_tokens: 4, output_tokens: 2 }, total_cost_usd: 0.01 } as never);
    expect(end[1]).toMatchObject({ type: "turn_ended", end: { status: "completed", steps: 1 } });
    expect(state.turn).toBeNull();
  });

  test("Claude Code cannot leave plan or loosen the mode by itself; Folio Note puts its mode back", () => {
    const asked: string[] = [];
    state.query = { setPermissionMode: async (mode: string) => (asked.push(mode), { mode }) } as never;
    state.accessMode = "plan";
    expect(readMessage({ type: "system", subtype: "status", status: null, permissionMode: "default" } as never)).toEqual([]);
    expect(state.accessMode as string).toBe("plan");
    state.accessMode = "manual";
    expect(readMessage({ type: "system", subtype: "status", status: null, permissionMode: "auto" } as never)).toEqual([]);
    expect(readMessage({ type: "system", subtype: "status", status: null, permissionMode: "bypassPermissions" } as never)).toEqual([]);
    expect(state.accessMode as string).toBe("manual");
    expect(asked).toEqual(["plan", "default", "default"]);
    state.accessMode = "auto";
    expect(readMessage({ type: "system", subtype: "status", status: null, permissionMode: "default" } as never)).toEqual([]);
    expect(state.accessMode as string).toBe("auto");
    state.query = null;
  });

  test("entering plan inside Claude Code is adopted and remembers the mode before", () => {
    state.accessMode = "accept_edits";
    const events = readMessage({ type: "system", subtype: "status", status: null, permissionMode: "plan" } as never);
    expect(events).toMatchObject([{ type: "session_updated", session: { access_mode: "plan" } }]);
    expect(state.modeBeforePlan as string).toBe("accept_edits");
    state.accessMode = "manual";
  });

  test("a stopped turn ends as cancelled and subagent chatter is skipped", () => {
    state.turn = { started: Date.now(), steps: 0, interrupted: true };
    expect(readMessage({ type: "assistant", parent_tool_use_id: "x", message: { content: [] } } as never)).toEqual([]);
    const end = readMessage({ type: "result", subtype: "error_during_execution", is_error: true } as never);
    expect(end[1]).toMatchObject({ end: { status: "cancelled" } });
  });

  test("a sign-in error asks for setup", () => {
    const events = readMessage({ type: "assistant", error: "authentication_failed", message: { content: [] } } as never);
    expect(events[0]).toMatchObject({ type: "setup_needed", issue: { kind: "sign_in" } });
  });

  test("a compaction boundary becomes a compacted event", () => {
    const events = readMessage({ type: "system", subtype: "compact_boundary", compact_metadata: { trigger: "manual", pre_tokens: 9 } } as never);
    expect(events).toEqual([{ type: "compacted" }]);
  });

  test("a new command list replaces the old one and updates the session", () => {
    state.commands = [{ name: "old", description: "" }];
    const commands = [{ name: "review", description: "Review", argumentHint: "" }, { name: "model", description: "", argumentHint: "" }, { name: "__hidden", description: "", argumentHint: "" }];
    const events = readMessage({ type: "system", subtype: "commands_changed", commands } as never);
    expect(state.commands).toEqual([{ name: "review", description: "Review" }]);
    expect(events[0]).toMatchObject({ type: "session_updated", session: { commands: [{ name: "review", description: "Review" }] } });
  });

  test("AskUserQuestion does not emit noisy raw tool rows", () => {
    state.turn = { started: Date.now(), steps: 0, interrupted: false };
    const useEvents = readMessage({
      type: "assistant",
      message: { id: "m2", content: [{ type: "tool_use", id: "q1", name: "AskUserQuestion", input: { questions: [] } }] },
    } as never);
    expect(useEvents).toEqual([]);
    const resultEvents = readMessage({
      type: "user",
      message: { content: [{ type: "tool_result", tool_use_id: "q1", is_error: true, content: [{ type: "text", text: "denied" }] }] },
    } as never);
    expect(resultEvents).toEqual([]);
  });
});
