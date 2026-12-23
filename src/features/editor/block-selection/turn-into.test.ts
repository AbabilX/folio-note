import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockRange } from "./block-range";
import { bullets, callout, code, columns, draw, headlessEditor, heading, image, paragraph, pickOf, quote, sampleTable, todos, toggle } from "./sample-blocks";
import { canTurnInto, turnBlocksInto, type TurnKind } from "./turn-into";

function turn(blocks: JSONContent[], kind: TurnKind, anchor: string, head = anchor) {
  const { state } = headlessEditor(...blocks);
  const change = turnBlocksInto(state, blockRange(state.doc, pickOf(state.doc, anchor, head))!, kind);
  if (!change) return "same";
  change.tr.doc.check();
  return `${draw(change.tr.doc)} | ${blockRange(change.tr.doc, change.pick)!.nodes.map(draw).join(" ")}`;
}

describe("turning picked blocks into another kind", () => {
  test("one block", () => {
    expect(turn([paragraph("a"), paragraph("b")], "heading2", "b")).toBe("a #b | #b");
    expect(turn([heading("a")], "callout", "a")).toBe("!a | !a");
    expect(turn([callout("a")], "text", "a")).toBe("a | a");
  });

  test("several blocks become one list, and a list becomes lines again", () => {
    expect(turn([paragraph("a"), heading("b"), callout("c"), paragraph("d")], "todo", "a", "c")).toBe("x[a, b, c] d | a b c");
    expect(turn([bullets("a", "b"), paragraph("c")], "text", "a", "b")).toBe("a b c | a b");
  });

  test("one item in the middle of a list", () => {
    expect(turn([bullets("a", "b", "c")], "todo", "b")).toBe("-[a] x[b] -[c] | b");
    expect(turn([bullets("a", "b", "c")], "heading1", "b")).toBe("-[a] #b -[c] | #b");
  });

  test("children of an item are kept", () => {
    expect(turn([bullets(["a", bullets("a1")])], "text", "a")).toBe("a -[a1] | a -[a1]");
    expect(turn([bullets(["a", paragraph("more")])], "todo", "a")).toBe("x[a{more}] | a{more}");
  });

  test("items next to a list of the new kind join it", () => {
    expect(turn([bullets("a", "b"), todos("c")], "todo", "b")).toBe("-[a] x[b, c] | b");
  });

  test("a quote holds every picked line and opens again", () => {
    expect(turn([paragraph("a"), paragraph("b")], "quote", "a", "b")).toBe(">(a b) | >(a b)");
    expect(turn([quote("a", "b")], "bullet", "a")).toBe("-[a, b] | a b");
  });

  test("tables, pictures and toggles among the picked blocks stay as they are", () => {
    expect(turn([paragraph("a"), sampleTable(), image("i"), toggle("t", paragraph("x")), paragraph("z")], "bullet", "a", "z")).toBe(
      "-[a] table(h1h2abcd) image:i T:t{x} -[z] | -[a] table(h1h2abcd) image:i T:t{x} -[z]",
    );
  });

  test("code keeps line breaks and formulas as text", () => {
    const line: JSONContent = {
      type: "paragraph",
      content: [{ type: "text", text: "one", marks: [{ type: "bold" }] }, { type: "hardBreak" }, { type: "mathInline", attrs: { latex: "x^2" } }],
    };
    expect(turn([line], "code", "one")).toBe("`one\n$x^2$` | `one\n$x^2$`");
  });

  test("code lines become line breaks, not one long line", () => {
    const { state } = headlessEditor(code("one\ntwo"));
    const change = turnBlocksInto(state, blockRange(state.doc, { anchor: 0, head: 0 })!, "text")!;
    expect(change.tr.doc.child(0).children.map((node) => node.text ?? node.type.name)).toEqual(["one", "hardBreak", "two"]);
  });

  test("marks and Bangla text stay", () => {
    const line: JSONContent = { type: "paragraph", content: [{ type: "text", text: "বাংলা", marks: [{ type: "bold" }] }] };
    const { state } = headlessEditor(line);
    const change = turnBlocksInto(state, blockRange(state.doc, { anchor: 0, head: 0 })!, "bullet")!;
    const text = change.tr.doc.child(0).child(0).child(0).child(0);
    expect(text.text).toBe("বাংলা");
    expect(text.marks[0].type.name).toBe("bold");
  });

  test("the kind it already has changes nothing", () => {
    expect(turn([heading("a", 2)], "heading2", "a")).toBe("same");
    expect(turn([bullets("a", "b")], "bullet", "a")).toBe("same");
    expect(turn([quote("a")], "quote", "a")).toBe("same");
    expect(turn([sampleTable()], "text", "h1")).toBe("same");
  });

  test("inside a column", () => {
    expect(turn([columns([paragraph("l")], [paragraph("r")])], "bullet", "l")).toBe("C{-[l]|r} | l");
  });

  test("is only offered when something can change", () => {
    const { state } = headlessEditor(sampleTable(), paragraph("p"));
    expect(canTurnInto(blockRange(state.doc, pickOf(state.doc, "h1"))!)).toBe(false);
    expect(canTurnInto(blockRange(state.doc, pickOf(state.doc, "h1", "p"))!)).toBe(true);
  });
});
