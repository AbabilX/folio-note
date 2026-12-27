import { describe, expect, test } from "bun:test";
import { copyText, removedChangedNotes, replayPrompt, rewindPlan, transcriptOf, truncateBefore } from "./rewind";
import type { AgentReply, ThreadMessage, UserMessage } from "./types";

function user(id: string, text: string, extra: Partial<UserMessage> = {}): UserMessage {
  return { role: "user", id, text, context: [], ...extra };
}

function reply(id: string, text: string, extra: Partial<AgentReply> = {}): AgentReply {
  return { role: "agent", id, parts: [{ type: "text", itemId: "x", text }], running: false, ...extra };
}

const thread: ThreadMessage[] = [
  user("u1", "first"),
  reply("a1", "one", { checkpoint: { session_id: "s1", id: "c1" } }),
  user("u2", "second"),
  reply("a2", "two", { checkpoint: { session_id: "s1", id: "c2" } }),
];

describe("truncateBefore", () => {
  test("keeps only the messages before the edited user message", () => {
    expect(truncateBefore(thread, "u2")?.map((message) => message.id)).toEqual(["u1", "a1"]);
    expect(truncateBefore(thread, "u1")).toEqual([]);
  });

  test("refuses unknown ids and agent replies", () => {
    expect(truncateBefore(thread, "nope")).toBeNull();
    expect(truncateBefore(thread, "a1")).toBeNull();
  });
});

describe("rewindPlan", () => {
  const claude = { transport: "claude_sdk" as const, sameAgent: true };

  test("editing the last message forks at the previous turn's checkpoint", () => {
    expect(rewindPlan(thread, "u2", claude)).toEqual({
      kept: thread.slice(0, 2),
      rewind: { type: "to", session_id: "s1", checkpoint: "c1" },
      replay: false,
    });
  });

  test("editing the first message starts a fresh session with nothing to replay", () => {
    expect(rewindPlan(thread, "u1", claude)).toEqual({ kept: [], rewind: { type: "fresh" }, replay: false });
  });

  test("OpenRouter rewinds to its checkpoint too", () => {
    expect(rewindPlan(thread, "u2", { transport: "openrouter", sameAgent: true })?.rewind).toEqual({ type: "to", session_id: "s1", checkpoint: "c1" });
  });

  test("ChatGPT rewinds to its checkpoint too", () => {
    expect(rewindPlan(thread, "u2", { transport: "chatgpt", sameAgent: true })?.rewind).toEqual({ type: "to", session_id: "s1", checkpoint: "c1" });
  });

  test("Antigravity starts fresh and replays the kept turns", () => {
    expect(rewindPlan(thread, "u2", { transport: "acp", sameAgent: true })).toMatchObject({ rewind: { type: "fresh" }, replay: true });
  });

  test("a missing checkpoint or a switched agent falls back to a fresh replay", () => {
    const old: ThreadMessage[] = [user("u1", "first"), reply("a1", "one"), user("u2", "second")];
    expect(rewindPlan(old, "u2", claude)).toMatchObject({ rewind: { type: "fresh" }, replay: true });
    expect(rewindPlan(thread, "u2", { transport: "claude_sdk", sameAgent: false })).toMatchObject({ rewind: { type: "fresh" }, replay: true });
  });

  test("an unknown message gives no plan", () => {
    expect(rewindPlan(thread, "a2", claude)).toBeNull();
  });
});

describe("transcriptOf", () => {
  test("lists each kept turn as user and assistant lines", () => {
    const text = transcriptOf(thread.slice(0, 2));
    expect(text).toContain("User: first");
    expect(text).toContain("Assistant: one");
  });

  test("keeps the newest turns when the transcript is too long", () => {
    const long: ThreadMessage[] = [user("u1", "old ".repeat(9000)), reply("a1", "x"), user("u2", "newest"), reply("a2", "y")];
    const text = transcriptOf(long, 1000);
    expect(text).toContain("newest");
    expect(text.length).toBeLessThanOrEqual(1200);
  });

  test("the replay prompt wraps the transcript before the new message", () => {
    const prompt = replayPrompt("User: hi", "new ask");
    expect(prompt.indexOf("<transcript>")).toBeLessThan(prompt.indexOf("new ask"));
    expect(prompt.endsWith("new ask")).toBe(true);
  });
});

describe("removedChangedNotes", () => {
  test("is true only when a removed reply finished a notes write", () => {
    const write: AgentReply = { role: "agent", id: "a3", running: false, parts: [{ type: "tool", tool: { id: "t", title: "edit", kind: "edit", status: "completed", folio_tool: "edit_page" } }] };
    const messages: ThreadMessage[] = [user("u0", "zero"), write, ...thread];
    expect(removedChangedNotes(messages, "u2")).toBe(false);
    expect(removedChangedNotes(messages, "u1")).toBe(false);
    expect(removedChangedNotes(messages, "u0")).toBe(true);
  });
});

describe("copyText", () => {
  test("copies the typed text, or the attachment names when there is none", () => {
    expect(copyText(user("u", "  hello\nworld "))).toBe("hello\nworld");
    expect(copyText(user("u", "", { attachments: [{ kind: "pdf", name: "a.pdf", size: 1 }, { kind: "image", name: "b.png", size: 2 }] }))).toBe("a.pdf\nb.png");
    expect(copyText(user("u", ""))).toBe("");
  });
});
