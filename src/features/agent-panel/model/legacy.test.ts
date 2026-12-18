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
        { type: "tool", tool: { id: "t", title: "read page", status: "completed", input: { page_id: 3 }, output: "x", cairn_tool: "read_page" } },
        { type: "tool", tool: { status: "failed" } },
      ],
    });
  });

  test("new messages pass through and a saved running reply is stopped", () => {
    const reply = { role: "agent", id: "a", running: true, parts: [{ type: "text", itemId: "x", text: "Hi" }] };
    const [result] = normalizeMessages([reply]);
    expect(result).toMatchObject({ running: false, parts: [{ itemId: "x" }] });
  });

  test("anything that is not a list gives no messages", () => {
    expect(normalizeMessages(null)).toEqual([]);
  });
});
