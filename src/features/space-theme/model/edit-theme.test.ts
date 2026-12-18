import { describe, expect, test } from "bun:test";
import { addColor, appendColor, cycleColors, removeColor, removeColorAt, setColor, withPreset } from "./edit-theme";

const base = { mode: "auto" as const, colors: ["#cfc6f2"], grain: 0.2, angle: 0.4 };

describe("edit theme", () => {
  test("adds up to three colors", () => {
    const two = addColor(base);
    expect(two.colors).toHaveLength(2);
    expect(two.colors[1]).toMatch(/^#[0-9a-f]{6}$/);
    const three = addColor(two);
    expect(addColor(three).colors).toHaveLength(3);
  });

  test("never removes the last color", () => {
    expect(removeColor(base).colors).toEqual(["#cfc6f2"]);
    expect(removeColor(addColor(base)).colors).toEqual(["#cfc6f2"]);
  });

  test("sets one color", () => {
    expect(setColor(addColor(base), 1, "#000000").colors).toEqual(["#cfc6f2", "#000000"]);
  });

  test("a preset keeps mode, grain and angle", () => {
    const next = withPreset(base, { name: "Sunset", colors: ["#111111", "#222222"] });
    expect(next).toEqual({ ...base, colors: ["#111111", "#222222"] });
  });
});

describe("picking colors on the grid", () => {
  const three = { ...base, colors: ["#111111", "#222222", "#333333"] };

  test("adds a chosen color at the end, up to three", () => {
    expect(appendColor(base, "#000000").colors).toEqual(["#cfc6f2", "#000000"]);
    expect(appendColor(three, "#000000").colors).toEqual(three.colors);
  });

  test("removes one chosen color but never the last", () => {
    expect(removeColorAt(three, 1).colors).toEqual(["#111111", "#333333"]);
    expect(removeColorAt(base, 0).colors).toEqual(["#cfc6f2"]);
  });

  test("cycling moves the first color to the end", () => {
    expect(cycleColors(three).colors).toEqual(["#222222", "#333333", "#111111"]);
    expect(cycleColors(base).colors).toEqual(["#cfc6f2"]);
  });
});
