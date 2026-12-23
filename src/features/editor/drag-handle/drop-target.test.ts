import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockRange } from "../block-selection/block-range";
import { relocateWithSelection } from "../block-selection/move-blocks";
import { bullets, code, columns, draw, image, liveState, paragraph, pickOf, posOf, quote, sampleTable, todos, toggle } from "../block-selection/sample-blocks";
import { dropSide, dropTarget } from "./drop-target";

function drop(blocks: JSONContent[], dragged: string | [string, string], over: string, side: "before" | "after") {
  const state = liveState(...blocks);
  const [anchor, head] = typeof dragged === "string" ? [dragged, dragged] : dragged;
  const range = blockRange(state.doc, pickOf(state.doc, anchor, head))!;
  const target = dropTarget(state.doc, range, posOf(state.doc, over), side);
  const change = target === null ? null : relocateWithSelection(state, range, target);
  if (!change) return "refused";
  change.tr.doc.check();
  return `${draw(change.tr.doc)} | ${blockRange(change.tr.doc, change.pick)!.nodes.map(draw).join(" ")}`;
}

describe("dropping dragged blocks", () => {
  for (const [name, block, inside, drawn] of [
    ["table", sampleTable(), "h1", "table(h1h2abcd)"],
    ["code block", code("x"), "x", "`x`"],
    ["toggle", toggle("t", paragraph("in")), "t", "T:t{in}"],
    ["list item", bullets("item"), "item", "-[item]"],
    ["quote", quote("q"), "q", ">(q)"],
  ] as const) {
    test(`a ${name} moves up and down without leaving anything behind`, () => {
      const up = drop([paragraph("first"), block, paragraph("last")], inside, "first", "before");
      const down = drop([paragraph("first"), block, paragraph("last")], inside, "last", "after");
      expect(up.split(" | ")[0]).toBe(`${drawn} first last`);
      expect(down.split(" | ")[0]).toBe(`first last ${drawn}`);
    });
  }

  test("all picked blocks travel together", () => {
    expect(drop([paragraph("a"), image("i"), paragraph("b"), paragraph("c")], ["a", "b"], "c", "after")).toBe("c a image:i b | a image:i b");
  });

  test("a table next to another table moves alone", () => {
    const second = JSON.parse(JSON.stringify(sampleTable()).replaceAll('"h1"', '"k1"'));
    expect(drop([sampleTable(), second, paragraph("end")], "h1", "end", "after")).toStartWith("table(k1h2abcd) end table(h1h2abcd)");
  });

  test("into and out of a list, a toggle and a column", () => {
    expect(drop([paragraph("p"), bullets("a", "b")], "p", "a", "after")).toBe("-[a] p -[b] | p");
    expect(drop([bullets("a", "b"), paragraph("p")], "b", "p", "after")).toBe("-[a] p -[b] | b");
    expect(drop([todos("a"), toggle("t", paragraph("x"))], "a", "x", "after")).toBe("T:t{x x[a]} | a");
    expect(drop([columns([paragraph("l")], [paragraph("r")])], "l", "r", "before")).toBe("C{_|l r} | l");
  });

  test("a cell and a quote are never opened, the block lands beside them", () => {
    expect(drop([paragraph("p"), sampleTable()], "p", "d", "after")).toBe("table(h1h2abcd) p | p");
    expect(drop([sampleTable(), quote("q")], "h1", "q", "after")).toBe(">(q) table(h1h2abcd) | table(h1h2abcd)");
  });

  test("a column layout never goes into another block, it lands beside it", () => {
    expect(drop([columns([paragraph("l")], [paragraph("r")]), toggle("t", paragraph("x"))], ["l", "r"], "x", "after")).toBe("T:t{x} C{l|r} | C{l|r}");
    expect(drop([columns([paragraph("l")], [paragraph("r")]), bullets("a", "b")], ["l", "r"], "a", "after")).toBe("-[a] C{l|r} -[b] | C{l|r}");
  });

  test("onto itself, beside itself or into itself changes nothing", () => {
    const blocks = [paragraph("p"), toggle("t", paragraph("x")), paragraph("q")];
    expect(drop(blocks, "t", "x", "after")).toBe("refused");
    expect(drop(blocks, "t", "t", "before")).toBe("refused");
    expect(drop(blocks, "t", "p", "after")).toBe("refused");
    expect(drop(blocks, "t", "q", "before")).toBe("refused");
  });
});

describe("which side of a block the pointer means", () => {
  test("the upper half is before, the lower half after", () => {
    expect(dropSide({ top: 100, bottom: 140 }, 110)).toBe("before");
    expect(dropSide({ top: 100, bottom: 140 }, 130)).toBe("after");
  });
});
