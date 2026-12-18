import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { findColored } from "./color-markdown";
import { ColorHighlight, TextColorMark } from "./color-marks";

const manager = new MarkdownManager({ extensions: [StarterKit, ColorHighlight, TextColorMark] });

function firstParagraph(markdown: string) {
  return manager.parse(markdown).content?.[0]?.content;
}

describe("colour markdown", () => {
  test("only allowed colour names are read", () => {
    expect(findColored('<span data-color="red">hi</span> x', "span")).toEqual({ raw: '<span data-color="red">hi</span>', color: "red", text: "hi" });
    expect(findColored('<span data-color="hotpink">hi</span>', "span")).toBeUndefined();
    expect(findColored('<span data-color="red" onclick="x">hi</span>', "span")).toBeUndefined();
    expect(findColored('<span style="color:red">hi</span>', "span")).toBeUndefined();
  });

  test("a closing tag inside code does not end the colour", () => {
    expect(findColored('<span data-color="red">`</span>` y</span>', "span")?.text).toBe("`</span>` y");
  });

  test("text colour becomes a mark with its colour", () => {
    expect(firstParagraph('a <span data-color="blue">b **c**</span>')).toEqual([
      { type: "text", text: "a " },
      { type: "text", text: "b ", marks: [{ type: "textColor", attrs: { color: "blue" } }] },
      { type: "text", text: "c", marks: [{ type: "bold" }, { type: "textColor", attrs: { color: "blue" } }] },
    ]);
  });

  test("coloured and plain highlights", () => {
    expect(firstParagraph('<mark data-color="green">x</mark> ==y==')).toEqual([
      { type: "text", text: "x", marks: [{ type: "highlight", attrs: { color: "green" } }] },
      { type: "text", text: " " },
      { type: "text", text: "y", marks: [{ type: "highlight" }] },
    ]);
  });

  test("round trips unchanged", () => {
    const markdown = 'a <span data-color="red">red</span> and <mark data-color="yellow">marked</mark> and ==plain==';
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });
});
