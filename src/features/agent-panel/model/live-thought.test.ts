import { describe, expect, test } from "bun:test";
import { liveThoughtIndex } from "./live-thought";
import type { ReplyPart } from "./types";

const thought = { type: "thought", itemId: "t", text: "hmm" } as unknown as ReplyPart;
const text = { type: "text", itemId: "x", text: "hi" } as unknown as ReplyPart;

describe("liveThoughtIndex", () => {
  test("the last part is a thought while running", () => expect(liveThoughtIndex([text, thought], true)).toBe(1));
  test("an earlier thought is not live", () => expect(liveThoughtIndex([thought, text], true)).toBe(-1));
  test("nothing is live once the reply ended", () => expect(liveThoughtIndex([thought], false)).toBe(-1));
  test("an empty reply has no live thought", () => expect(liveThoughtIndex([], true)).toBe(-1));
});
