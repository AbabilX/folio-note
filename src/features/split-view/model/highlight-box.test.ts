import { describe, expect, test } from "bun:test";
import { highlightBox } from "./highlight-box";

const container = { left: 100, top: 50, width: 1000, height: 600 };
const pane = { left: 100, top: 50, width: 600, height: 600 };

describe("highlightBox", () => {
  test("left and right cover half the pane", () => {
    expect(highlightBox("left", pane, container)).toEqual({ left: 0, top: 0, width: 300, height: 600 });
    expect(highlightBox("right", pane, container)).toEqual({ left: 300, top: 0, width: 300, height: 600 });
  });

  test("center covers the whole pane, measured from the container", () => {
    const side = { left: 700, top: 50, width: 400, height: 600 };
    expect(highlightBox("center", side, container)).toEqual({ left: 600, top: 0, width: 400, height: 600 });
  });
});
