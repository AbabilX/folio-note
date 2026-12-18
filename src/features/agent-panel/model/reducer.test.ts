import { describe, expect, test } from "bun:test";
import { applyEvent, emptyReply } from "./reducer";
import type { AgentEvent } from "./types";

function run(events: AgentEvent[]) {
  return events.reduce(applyEvent, emptyReply("r1"));
}

describe("applyEvent", () => {
  test("deltas join into one text part", () => {
    const reply = run([
      { kind: "text", text: "Hel", delta: true },
      { kind: "text", text: "lo", delta: true },
    ]);
    expect(reply.parts).toEqual([{ type: "text", text: "Hello" }]);
  });

  test("whole text blocks become paragraphs of the same part", () => {
    const reply = run([
      { kind: "text", text: "One.", delta: false },
      { kind: "text", text: "Two.", delta: false },
    ]);
    expect(reply.parts).toEqual([{ type: "text", text: "One.\n\nTwo." }]);
  });

  test("a tool step sits between texts and gets its result", () => {
    const reply = run([
      { kind: "text", text: "Looking.", delta: false },
      { kind: "tool_use", id: "t1", name: "search", input: '{"query":"x"}' },
      { kind: "tool_result", id: "t1", text: "found", is_error: false },
      { kind: "text", text: "Done.", delta: false },
    ]);
    expect(reply.parts.map((part) => part.type)).toEqual(["text", "tool", "text"]);
    expect(reply.parts[1]).toMatchObject({ output: "found", finished: true, isError: false });
  });

  test("a result for an unknown step is ignored", () => {
    const reply = run([{ kind: "tool_result", id: "nope", text: "x", is_error: false }]);
    expect(reply.parts).toEqual([]);
  });

  test("errors are their own part and done stops the run", () => {
    const reply = run([
      { kind: "error", message: "Not logged in" },
      { kind: "done", seconds: 21, steps: 4, session_id: "s", stopped: false },
    ]);
    expect(reply.parts).toEqual([{ type: "error", message: "Not logged in" }]);
    expect(reply).toMatchObject({ running: false, seconds: 21, steps: 4, stopped: false });
  });

  test("done marks unfinished steps finished", () => {
    const reply = run([
      { kind: "tool_use", id: "t1", name: "read_page", input: "{}" },
      { kind: "done", seconds: 1, steps: 1, session_id: "", stopped: true },
    ]);
    expect(reply.parts[0]).toMatchObject({ finished: true });
  });
});
