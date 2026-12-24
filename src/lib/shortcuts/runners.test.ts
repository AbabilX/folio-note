import { describe, expect, test } from "bun:test";
import { hasRunner, registerRunner, runShortcutAction } from "./runners";

describe("shortcut runners", () => {
  test("runs the handler a shortcut registered", () => {
    let runs = 0;
    const stop = registerRunner("new-page", { current: () => void (runs += 1) });
    expect(runShortcutAction("new-page")).toBe(true);
    expect(runs).toBe(1);
    stop();
    expect(hasRunner("new-page")).toBe(false);
    expect(runShortcutAction("new-page")).toBe(false);
  });

  test("moves on past a handler that does not take it", () => {
    const calls: string[] = [];
    const first = registerRunner("find-in-page", { current: () => (calls.push("first"), false) });
    const second = registerRunner("find-in-page", { current: () => void calls.push("second") });
    const third = registerRunner("find-in-page", { current: () => void calls.push("third") });
    expect(runShortcutAction("find-in-page")).toBe(true);
    expect(calls).toEqual(["first", "second"]);
    first();
    second();
    third();
  });

  test("hands over an event no handler can mistake for a key press", () => {
    let seen: KeyboardEvent | null = null;
    const stop = registerRunner("duplicate-page", { current: (event) => void (seen = event) });
    runShortcutAction("duplicate-page");
    expect(seen!.key).toBe("");
    expect(seen!.metaKey || seen!.ctrlKey || seen!.shiftKey || seen!.altKey).toBe(false);
    stop();
  });
});
