import { describe, expect, test } from "bun:test";
import { closeOnEscape } from "./escape-to-close";

function fakeEvent(key: string) {
  const calls: string[] = [];
  const event = {
    key,
    preventDefault: () => calls.push("preventDefault"),
    stopPropagation: () => calls.push("stopPropagation"),
  };
  return { event, calls };
}

describe("closeOnEscape", () => {
  test("closes the viewer and keeps the key away from the editor", () => {
    const { event, calls } = fakeEvent("Escape");
    let closed = 0;
    expect(closeOnEscape(event, () => closed++)).toBe(true);
    expect(closed).toBe(1);
    expect(calls).toEqual(["preventDefault", "stopPropagation"]);
  });

  test("ignores every other key", () => {
    const { event, calls } = fakeEvent("a");
    let closed = 0;
    expect(closeOnEscape(event, () => closed++)).toBe(false);
    expect(closed).toBe(0);
    expect(calls).toEqual([]);
  });
});
