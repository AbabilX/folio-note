import { describe, expect, test } from "bun:test";
import { taskKeyAction, type TaskKeyPress } from "./task-keys";

function press(key: string, change: Partial<TaskKeyPress> = {}): TaskKeyPress {
  return { key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, onRow: true, index: 1, count: 3, ...change };
}

describe("taskKeyAction", () => {
  test("up and down move and stop at the ends", () => {
    expect(taskKeyAction(press("ArrowDown"))).toEqual({ type: "move", index: 2 });
    expect(taskKeyAction(press("ArrowDown", { index: 2 }))).toEqual({ type: "move", index: 2 });
    expect(taskKeyAction(press("ArrowUp", { index: 0 }))).toEqual({ type: "move", index: 0 });
  });

  test("Space ticks, Enter opens, D picks a date, Escape closes", () => {
    expect(taskKeyAction(press(" "))).toEqual({ type: "toggle" });
    expect(taskKeyAction(press("Enter"))).toEqual({ type: "open" });
    expect(taskKeyAction(press("d"))).toEqual({ type: "date" });
    expect(taskKeyAction(press("D", { shiftKey: true }))).toEqual({ type: "date" });
    expect(taskKeyAction(press("Escape"))).toEqual({ type: "close" });
  });

  test("leaves Space and Enter to a focused button inside the row", () => {
    expect(taskKeyAction(press(" ", { onRow: false }))).toBeNull();
    expect(taskKeyAction(press("Enter", { onRow: false }))).toBeNull();
    expect(taskKeyAction(press("ArrowDown", { onRow: false }))).toEqual({ type: "move", index: 2 });
  });

  test("leaves shortcuts with a modifier alone and does nothing without rows", () => {
    expect(taskKeyAction(press("d", { metaKey: true }))).toBeNull();
    expect(taskKeyAction(press("ArrowDown", { altKey: true }))).toBeNull();
    expect(taskKeyAction(press("x"))).toBeNull();
    expect(taskKeyAction(press("ArrowDown", { count: 0 }))).toBeNull();
  });
});
