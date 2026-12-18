import { describe, expect, test } from "bun:test";
import { canStartNewThread, newThreadHint } from "./new-thread-rule";

describe("canStartNewThread", () => {
  test("allowed when idle and the thread has messages", () => {
    expect(canStartNewThread({ running: false, messageCount: 2 })).toBe(true);
  });

  test("blocked while the agent is running", () => {
    expect(canStartNewThread({ running: true, messageCount: 2 })).toBe(false);
  });

  test("blocked when the thread is still empty", () => {
    expect(canStartNewThread({ running: false, messageCount: 0 })).toBe(false);
  });
});

describe("newThreadHint", () => {
  test("explains the empty thread", () => {
    expect(newThreadHint({ running: false, messageCount: 0 })).toBe("You're already in a new thread");
  });

  test("plain label otherwise", () => {
    expect(newThreadHint({ running: false, messageCount: 1 })).toBe("New thread");
    expect(newThreadHint({ running: true, messageCount: 0 })).toBe("New thread");
  });
});
