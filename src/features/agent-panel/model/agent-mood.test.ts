import { describe, expect, test } from "bun:test";
import type { PermissionRequest, ToolCard } from "./agent-types";
import { derivePanelMood, deriveReplyMood, moodLabel } from "./agent-mood";
import type { AgentReply, ThreadMessage } from "./types";

function makeTool(overrides: Partial<ToolCard> = {}): ToolCard {
  return {
    id: "tool-1",
    title: "Read page",
    kind: "read",
    status: "running",
    folio_tool: "read_page",
    ...overrides,
  };
}

function makePermission(tool = makeTool({ folio_tool: "edit_lines", kind: "edit", title: "Edit lines" })): PermissionRequest {
  return {
    request_id: "req-1",
    tool,
    options: [{ id: "allow", name: "Allow", kind: "allow_once" }],
  };
}

function makeReply(overrides: Partial<AgentReply> = {}): AgentReply {
  return {
    role: "agent",
    id: "reply-1",
    parts: [],
    running: true,
    ...overrides,
  };
}

describe("deriveReplyMood", () => {
  test("completed reply without pending permissions is idle", () => {
    expect(deriveReplyMood(makeReply({ running: false, parts: [{ type: "text", itemId: "1", text: "Done" }] }))).toBe("idle");
  });

  test("unanswered permission takes highest priority", () => {
    const reply = makeReply({
      running: true,
      parts: [
        { type: "thought", itemId: "1", text: "Planning" },
        { type: "tool", tool: makeTool({ folio_tool: "edit_lines", kind: "edit", status: "running" }) },
        { type: "permission", request: makePermission(), answer: "" },
      ],
    });
    expect(deriveReplyMood(reply)).toBe("permission");
  });

  test("answered permission does not stay in permission mood", () => {
    const reply = makeReply({
      running: true,
      parts: [
        { type: "permission", request: makePermission(), answer: "Allowed" },
        { type: "tool", tool: makeTool({ folio_tool: "edit_lines", kind: "edit", status: "running" }) },
      ],
    });
    expect(deriveReplyMood(reply)).toBe("writing");
  });

  test("active write tool puts mascot into writing mood", () => {
    const reply = makeReply({
      running: true,
      parts: [{ type: "tool", tool: makeTool({ folio_tool: "create_page", kind: "edit", status: "pending" }) }],
    });
    expect(deriveReplyMood(reply)).toBe("writing");
  });

  test("streaming text response puts mascot into writing mood", () => {
    const reply = makeReply({
      running: true,
      parts: [
        { type: "thought", itemId: "1", text: "Checked" },
        { type: "text", itemId: "2", text: "Here is the summary" },
      ],
    });
    expect(deriveReplyMood(reply)).toBe("writing");
  });

  test("running read tool or thought keeps mascot in thinking mood", () => {
    const reading = makeReply({
      running: true,
      parts: [{ type: "tool", tool: makeTool({ folio_tool: "search", kind: "read", status: "running" }) }],
    });
    const thinking = makeReply({
      running: true,
      parts: [{ type: "thought", itemId: "1", text: "Inspecting spaces" }],
    });
    expect(deriveReplyMood(reading)).toBe("thinking");
    expect(deriveReplyMood(thinking)).toBe("thinking");
  });

  test("newly started empty reply is thinking", () => {
    expect(deriveReplyMood(makeReply({ running: true, parts: [] }))).toBe("thinking");
  });
});

describe("derivePanelMood", () => {
  test("idle thread with nothing starting is idle", () => {
    expect(derivePanelMood([], false, false)).toBe("idle");
  });

  test("starting session is thinking", () => {
    expect(derivePanelMood([], false, true)).toBe("thinking");
  });

  test("uses the latest agent reply when running", () => {
    const messages: ThreadMessage[] = [
      { role: "user", id: "u1", text: "Update page", context: [] },
      makeReply({ running: true, parts: [{ type: "tool", tool: makeTool({ folio_tool: "update_page", status: "running" }) }] }),
    ];
    expect(derivePanelMood(messages, true, false)).toBe("writing");
  });

  test("falls back to thinking when running before reply row exists", () => {
    const messages: ThreadMessage[] = [{ role: "user", id: "u1", text: "Hi", context: [] }];
    expect(derivePanelMood(messages, true, false)).toBe("thinking");
  });

  test("provides human labels for each mood", () => {
    expect(moodLabel("idle")).toBe("Ready");
    expect(moodLabel("thinking")).toBe("Thinking…");
    expect(moodLabel("writing")).toBe("Writing…");
    expect(moodLabel("permission")).toBe("Waiting for approval");
  });
});
