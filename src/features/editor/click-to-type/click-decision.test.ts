import { describe, expect, test } from "bun:test";
import { decideClick, type MeasuredBlock } from "./click-decision";

function block(kind: MeasuredBlock["kind"], top: number, bottom: number, emptyParagraph = false): MeasuredBlock {
  return { kind, top, bottom, emptyParagraph };
}

const textThenImage = [block("text", 0, 30), block("solid", 40, 240)];

describe("decideClick below the last block", () => {
  test("adds an empty paragraph after a last block with text", () => {
    expect(decideClick({ blocks: [block("text", 0, 30)], clickY: 200, locked: false })).toEqual({ action: "insert", index: 1 });
  });

  test("adds an empty paragraph after a last image", () => {
    expect(decideClick({ blocks: textThenImage, clickY: 400, locked: false })).toEqual({ action: "insert", index: 2 });
  });

  test("only focuses a last empty paragraph instead of adding another", () => {
    const blocks = [block("solid", 0, 200), block("text", 206, 236, true)];
    expect(decideClick({ blocks, clickY: 400, locked: false })).toEqual({ action: "focus", index: 1 });
  });

  test("an empty page focuses its only empty paragraph", () => {
    expect(decideClick({ blocks: [block("text", 0, 30, true)], clickY: 300, locked: false })).toEqual({ action: "focus", index: 0 });
  });
});

describe("decideClick between blocks", () => {
  test("between two text blocks leaves the editor's own behaviour", () => {
    const blocks = [block("text", 0, 30), block("text", 36, 66)];
    expect(decideClick({ blocks, clickY: 33, locked: false })).toEqual({ action: "none" });
  });

  test("right above a solid block adds a paragraph before it", () => {
    const blocks = [block("solid", 0, 200), block("solid", 210, 400)];
    expect(decideClick({ blocks, clickY: 205, locked: false })).toEqual({ action: "insert", index: 1 });
  });

  test("between text and a solid block adds a paragraph between them", () => {
    expect(decideClick({ blocks: textThenImage, clickY: 35, locked: false })).toEqual({ action: "insert", index: 1 });
  });

  test("next to an empty paragraph focuses it instead of adding another", () => {
    const blocks = [block("solid", 0, 200), block("text", 206, 236, true), block("solid", 242, 400)];
    expect(decideClick({ blocks, clickY: 239, locked: false })).toEqual({ action: "focus", index: 1 });
    expect(decideClick({ blocks, clickY: 203, locked: false })).toEqual({ action: "focus", index: 1 });
  });

  test("above a first solid block adds a paragraph at the top", () => {
    expect(decideClick({ blocks: [block("solid", 20, 200)], clickY: 5, locked: false })).toEqual({ action: "insert", index: 0 });
  });

  test("above a first text block leaves the editor's own behaviour", () => {
    expect(decideClick({ blocks: [block("text", 20, 50)], clickY: 5, locked: false })).toEqual({ action: "none" });
  });
});

describe("decideClick does nothing", () => {
  test("on a locked page", () => {
    expect(decideClick({ blocks: textThenImage, clickY: 400, locked: true })).toEqual({ action: "none" });
  });

  test("when the click is inside a block", () => {
    expect(decideClick({ blocks: textThenImage, clickY: 100, locked: false })).toEqual({ action: "none" });
  });

  test("when there are no blocks", () => {
    expect(decideClick({ blocks: [], clickY: 10, locked: false })).toEqual({ action: "none" });
  });
});
