import { describe, expect, test } from "bun:test";
import { makeNode } from "../../tree/test-nodes";
import { MAX_ESSENTIALS, canPin, dropMessage, isPinned, pinRefusal } from "./essentials-rules";

const pins = (count: number) => Array.from({ length: count }, (_, index) => makeNode(index + 1, null, index));

describe("essentials rules", () => {
  test("the drop zone invites a drop until the grid is full", () => {
    expect(dropMessage(0)).toBe("Drop to add to Essentials");
    expect(dropMessage(MAX_ESSENTIALS - 1)).toBe("Drop to add to Essentials");
    expect(dropMessage(MAX_ESSENTIALS)).toBe("Essentials is full (12)");
  });

  test("knows which items are pinned", () => {
    expect(isPinned(pins(3), 2)).toBe(true);
    expect(isPinned(pins(3), 9)).toBe(false);
  });

  test("refuses a new pin when full but allows one already pinned", () => {
    expect(pinRefusal(pins(MAX_ESSENTIALS), 99)).toBe("Essentials is full (12)");
    expect(pinRefusal(pins(MAX_ESSENTIALS), 1)).toBeNull();
    expect(pinRefusal(pins(2), 99)).toBeNull();
  });
});

describe("only pages and files can be pinned", () => {
  test("folders are refused", () => {
    expect(canPin("folder")).toBe(false);
    expect(canPin("page")).toBe(true);
    expect(canPin("file")).toBe(true);
  });
});
