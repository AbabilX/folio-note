import { describe, expect, test } from "bun:test";
import { normalizeMessages } from "./legacy";

describe("normalizeMessages", () => {
  test("old text and tool parts become the new shapes", () => {
    const old = [
      { role: "user", id: "u", text: "Hi", context: [] },
      {
        role: "agent",
        id: "a",
        running: false,
        seconds: 5,
        steps: 1,
        stopped: true,
        parts: [
          { type: "text", text: "Hello" },
          { type: "tool", id: "t", name: "read_page", input: '{"page_id":3}', output: "x", isError: false, finished: true },
          { type: "tool", id: "u", name: "edit_page", input: "{}", output: "bad", isError: true, finished: true },
        ],
      },
    ];
    const [user, reply] = normalizeMessages(old);
    expect(user).toEqual(old[0] as never);
    expect(reply).toMatchObject({
      end: { status: "cancelled", seconds: 5, steps: 1 },
      parts: [
        { type: "text", itemId: "0", text: "Hello" },
        { type: "tool", tool: { id: "t", title: "read page", status: "completed", input: { page_id: 3 }, output: "x", folio_tool: "read_page" } },
        { type: "tool", tool: { status: "failed" } },
      ],
    });
  });

  test("new messages pass through and a saved running reply is stopped", () => {
    const reply = { role: "agent", id: "a", running: true, parts: [{ type: "text", itemId: "x", text: "Hi" }] };
    const [result] = normalizeMessages([reply]);
    expect(result).toMatchObject({ running: false, parts: [{ itemId: "x" }] });
  });

  test("a tool saved with the old cairn_tool field gets folio_tool", () => {
    const tool = { id: "t", title: "read page", kind: "read", status: "completed", cairn_tool: "read_page" };
    const [reply] = normalizeMessages([{ role: "agent", id: "a", parts: [{ type: "tool", tool }] }]);
    expect(reply).toMatchObject({ parts: [{ type: "tool", tool: { folio_tool: "read_page" } }] });
    expect(JSON.stringify(reply)).not.toContain("cairn_tool");
  });

  test("anything that is not a list gives no messages", () => {
    expect(normalizeMessages(null)).toEqual([]);
  });
});

describe("normalizeMessages keeps rewind data", () => {
  test("a saved reply keeps its checkpoint and a user message keeps its notice", () => {
    const saved = [
      { role: "user", id: "u", text: "Hi", context: [], rewind_notice: true },
      { role: "agent", id: "a", running: false, parts: [], checkpoint: { session_id: "s", id: "c" } },
    ];
    const [first, second] = normalizeMessages(saved);
    expect(first.role === "user" && first.rewind_notice).toBe(true);
    expect(second.role === "agent" && second.checkpoint).toEqual({ session_id: "s", id: "c" });
  });
});
