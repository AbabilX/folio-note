import { describe, expect, test } from "bun:test";
import { dropZoneFor } from "./drop-zone";

const pane = { left: 100, width: 1000 };

describe("dropZoneFor", () => {
  test("the left 30% of a single pane splits to the left", () => {
    expect(dropZoneFor(100, pane, 1)).toBe("left");
    expect(dropZoneFor(399, pane, 1)).toBe("left");
  });

  test("the right 30% of a single pane splits to the right", () => {
    expect(dropZoneFor(801, pane, 1)).toBe("right");
    expect(dropZoneFor(1100, pane, 1)).toBe("right");
  });

  test("the middle of a single pane replaces it", () => {
    expect(dropZoneFor(400, pane, 1)).toBe("center");
    expect(dropZoneFor(600, pane, 1)).toBe("center");
    expect(dropZoneFor(800, pane, 1)).toBe("center");
  });

  test("with two panes open every spot replaces the pane", () => {
    expect(dropZoneFor(110, pane, 2)).toBe("center");
    expect(dropZoneFor(1090, pane, 2)).toBe("center");
  });

  test("a pane with no width never splits", () => {
    expect(dropZoneFor(100, { left: 100, width: 0 }, 1)).toBe("center");
  });
});
