import { describe, expect, test } from "bun:test";
import { draggedPosition, hiddenHeight, repositionKey } from "./reposition";

describe("cover reposition", () => {
  test("knows how much of the picture is cut off", () => {
    expect(hiddenHeight({ width: 1000, height: 800 }, { width: 500, height: 200 })).toBe(200);
    expect(hiddenHeight({ width: 1000, height: 100 }, { width: 500, height: 200 })).toBe(0);
    expect(hiddenHeight({ width: 0, height: 0 }, { width: 500, height: 200 })).toBe(0);
  });

  test("dragging down shows more of the top and stays in range", () => {
    expect(draggedPosition(50, 20, 200)).toBe(40);
    expect(draggedPosition(50, -20, 200)).toBe(60);
    expect(draggedPosition(50, 9999, 200)).toBe(0);
    expect(draggedPosition(50, -9999, 200)).toBe(100);
    expect(draggedPosition(50, 40, 0)).toBe(50);
  });

  test("arrows move, Enter saves, Escape cancels", () => {
    expect(repositionKey("ArrowDown", 50, false)).toEqual({ type: "move", y: 48 });
    expect(repositionKey("ArrowUp", 50, false)).toEqual({ type: "move", y: 52 });
    expect(repositionKey("ArrowUp", 95, true)).toEqual({ type: "move", y: 100 });
    expect(repositionKey("Enter", 50, false)).toEqual({ type: "save" });
    expect(repositionKey("Escape", 50, false)).toEqual({ type: "cancel" });
    expect(repositionKey("a", 50, false)).toBeNull();
  });
});
