import { describe, expect, test } from "bun:test";
import { state } from "./state";
import { readMessage } from "./stream";

function startTurn(promptUuid: string) {
  state.turn = { started: Date.now(), steps: 0, interrupted: false };
  state.lastEntry = promptUuid;
}

describe("checkpoint", () => {
  test("a turn ends with the uuid of its last transcript entry, right before turn_ended", () => {
    startTurn("p1");
    readMessage({ type: "assistant", uuid: "a1", message: { id: "m1", content: [{ type: "tool_use", id: "t1", name: "Read", input: {} }] } } as never);
    readMessage({ type: "user", uuid: "u1", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: "x" }] } } as never);
    readMessage({ type: "assistant", uuid: "a2", message: { id: "m2", content: [{ type: "text", text: "Done" }] } } as never);
    const end = readMessage({ type: "result", subtype: "success", uuid: "r1", usage: {} } as never);
    expect(end.map((event) => event.type)).toEqual(["usage", "checkpoint", "turn_ended"]);
    expect(end[1]).toEqual({ type: "checkpoint", id: "a2" });
    expect(state.lastEntry).toBeNull();
  });

  test("subagent messages, stream events and the init message never become the checkpoint", () => {
    startTurn("p2");
    readMessage({ type: "system", subtype: "init", uuid: "i1", session_id: "s-cp" } as never);
    readMessage({ type: "assistant", uuid: "sub1", parent_tool_use_id: "t9", message: { id: "m3", content: [] } } as never);
    readMessage({ type: "stream_event", uuid: "e1", event: { type: "message_start", message: { id: "m4" } } } as never);
    const end = readMessage({ type: "result", subtype: "success", usage: {} } as never);
    expect(end[1]).toEqual({ type: "checkpoint", id: "p2" });
  });

  test("a compaction boundary counts as a transcript entry", () => {
    startTurn("p3");
    readMessage({ type: "system", subtype: "compact_boundary", uuid: "cb1" } as never);
    const end = readMessage({ type: "result", subtype: "success", usage: {} } as never);
    expect(end[1]).toEqual({ type: "checkpoint", id: "cb1" });
  });

  test("a turn with no known entry sends no checkpoint", () => {
    state.turn = { started: Date.now(), steps: 0, interrupted: false };
    state.lastEntry = null;
    const end = readMessage({ type: "result", subtype: "success", usage: {} } as never);
    expect(end.map((event) => event.type)).toEqual(["usage", "turn_ended"]);
  });
});
