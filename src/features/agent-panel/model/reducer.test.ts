import { describe, expect, test } from "bun:test";
import type { AgentEvent, ToolCard } from "./agent-types";
import { answerPermission, applyEvent, emptyReply, markCheckpoint } from "./reducer";
import type { AgentReply } from "./types";

function run(events: AgentEvent[]): AgentReply {
  return events.reduce(applyEvent, emptyReply("r1"));
}

const readTool: ToolCard = { id: "t1", title: "read page", kind: "read", status: "running", input: { page_id: 4 }, folio_tool: "read_page" };

describe("applyEvent", () => {
  test("a compaction from the agent shows as a divider row", () => {
    expect(run([{ type: "compacted" }]).parts).toEqual([{ type: "compacted", text: "Conversation compacted" }]);
  });

  test("joins deltas of the same item and starts a new bubble for a new item", () => {
    const reply = run([
      { type: "message_delta", item_id: "a", text: "Hel" },
      { type: "message_delta", item_id: "a", text: "lo" },
      { type: "message_delta", item_id: "b", text: "Next" },
    ]);
    expect(reply.parts).toEqual([
      { type: "text", itemId: "a", text: "Hello" },
      { type: "text", itemId: "b", text: "Next" },
    ]);
  });

  test("thoughts are kept apart from text", () => {
    const reply = run([
      { type: "thought_delta", item_id: "a", text: "Think" },
      { type: "message_delta", item_id: "a", text: "Say" },
      { type: "thought_delta", item_id: "a", text: "ing" },
    ]);
    expect(reply.parts[0]).toEqual({ type: "thought", itemId: "a", text: "Thinking" });
    expect(reply.parts[1]).toEqual({ type: "text", itemId: "a", text: "Say" });
  });

  test("a tool with the same id is updated in place and keeps its input", () => {
    const reply = run([
      { type: "tool", tool: readTool },
      { type: "tool", tool: { id: "t1", title: "read page", kind: "read", status: "completed", output: "# Page" } },
    ]);
    expect(reply.parts).toHaveLength(1);
    expect(reply.parts[0]).toMatchObject({ type: "tool", tool: { status: "completed", output: "# Page", input: { page_id: 4 } } });
  });

  test("a new plan replaces the old one", () => {
    const reply = run([
      { type: "plan", steps: [{ text: "One", status: "in_progress" }] },
      { type: "message_delta", item_id: "a", text: "x" },
      { type: "plan", steps: [{ text: "One", status: "completed" }] },
    ]);
    expect(reply.parts.filter((part) => part.type === "plan")).toHaveLength(1);
    expect(reply.parts[0]).toMatchObject({ steps: [{ status: "completed" }] });
  });

  test("permissions, blocked writes, notices and setup issues become parts", () => {
    const reply = run([
      { type: "permission_requested", request: { request_id: "p1", tool: readTool, options: [] } },
      { type: "permission_auto_denied", tool: readTool, reason: "off" },
      { type: "notice", text: "Hi" },
      { type: "setup_needed", issue: { kind: "sign_in", message: "Sign in" } },
    ]);
    expect(reply.parts.map((part) => part.type)).toEqual(["permission", "blocked", "notice", "setup"]);
    expect(reply.parts[0]).toMatchObject({ answer: "" });
  });

  test("usage is kept on the reply", () => {
    expect(run([{ type: "usage", usage: { output_tokens: 9 } }]).usage).toEqual({ output_tokens: 9 });
  });

  test("turn end stops the reply, withdraws open permissions and settles open tools", () => {
    const reply = run([
      { type: "tool", tool: readTool },
      { type: "permission_requested", request: { request_id: "p1", tool: readTool, options: [] } },
      { type: "turn_ended", end: { status: "cancelled", seconds: 4, steps: 1 } },
    ]);
    expect(reply.running).toBe(false);
    expect(reply.end).toEqual({ status: "cancelled", seconds: 4, steps: 1 });
    expect(typeof reply.endedAt).toBe("number");
    expect(reply.parts[0]).toMatchObject({ tool: { status: "declined" } });
    expect(reply.parts[1]).toMatchObject({ answer: "withdrawn" });
  });

  test("a failed turn with a message adds an error", () => {
    const reply = run([{ type: "turn_ended", end: { status: "failed", message: "Boom", seconds: 1, steps: 0 } }]);
    expect(reply.parts).toEqual([{ type: "error", message: "Boom" }]);
    expect(reply.parts.length).toBe(1);
  });

  test("the agent exiting mid turn ends the reply as failed", () => {
    const reply = run([{ type: "exited", reason: "crashed" }]);
    expect(reply.running).toBe(false);
    expect(reply.end?.status).toBe("failed");
    expect(reply.parts).toEqual([{ type: "error", message: "crashed" }]);
  });

  test("session events do not touch the reply", () => {
    const start = emptyReply("r1");
    expect(applyEvent(start, { type: "session_started", session_id: "s" })).toBe(start);
    expect(applyEvent(start, { type: "turn_started" })).toBe(start);
  });
});

describe("answerPermission", () => {
  test("records the chosen option", () => {
    const reply = run([{ type: "permission_requested", request: { request_id: "p1", tool: readTool, options: [] } }]);
    expect(answerPermission(reply, "p1", "allow")).toMatchObject({ parts: [{ answer: "allow" }] });
  });
});

describe("markCheckpoint", () => {
  test("remembers the backend checkpoint with the session it belongs to", () => {
    const reply = markCheckpoint(emptyReply("r1"), "s1", "c1");
    expect(reply.checkpoint).toEqual({ session_id: "s1", id: "c1" });
  });

  test("a checkpoint event alone does not change the reply's parts", () => {
    expect(run([{ type: "checkpoint", id: "c1" }]).parts).toEqual([]);
  });
});

test("a problem with its own card is not told twice", () => {
  const issue = { kind: "account" as const, message: "You reached a usage limit.", action: "manage_usage" };
  const end = { status: "failed" as const, message: issue.message, seconds: 1, steps: 0 };
  const reply = [{ type: "setup_needed" as const, issue }, { type: "turn_ended" as const, end }].reduce(applyEvent, emptyReply("r"));
  expect(reply.parts.map((part) => part.type)).toEqual(["setup"]);
  expect(applyEvent(emptyReply("r"), { type: "turn_ended", end }).parts.map((part) => part.type)).toEqual(["error"]);
});
