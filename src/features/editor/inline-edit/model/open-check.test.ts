import { describe, expect, test } from "bun:test";
import { CODE_BLOCK_MESSAGE, openCheck } from "./open-check";

describe("openCheck", () => {
  test("opens in a normal focused, editable block", () => {
    expect(openCheck({ editable: true, focused: true, inCodeBlock: false })).toEqual({ kind: "open" });
  });

  test("explains why it cannot open inside a code block", () => {
    expect(openCheck({ editable: true, focused: true, inCodeBlock: true })).toEqual({ kind: "explain", message: CODE_BLOCK_MESSAGE });
    expect(CODE_BLOCK_MESSAGE).toBe("AI edit is not available inside code blocks");
  });

  test("ignores the shortcut when the editor is not focused or read-only", () => {
    expect(openCheck({ editable: false, focused: true, inCodeBlock: true })).toEqual({ kind: "ignore" });
    expect(openCheck({ editable: true, focused: false, inCodeBlock: false })).toEqual({ kind: "ignore" });
  });
});
