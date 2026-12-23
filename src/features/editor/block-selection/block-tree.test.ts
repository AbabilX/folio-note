import { describe, expect, test } from "bun:test";
import { blockPosAt, edgeBlock, visibleBlocks } from "./block-tree";
import { bullets, callout, columns, divider, docOf, draw, heading, image, paragraph, posOf, quote, sampleTable, textStart, toggle } from "./sample-blocks";

const drawAt = (doc: ReturnType<typeof docOf>, pos: number | null) => (pos === null ? null : draw(doc.nodeAt(pos)!));

describe("which block a place in the page belongs to", () => {
  test("text in a plain block", () => {
    const doc = docOf(paragraph("one"), heading("আমার শিরোনাম"));
    expect(drawAt(doc, blockPosAt(doc, 2))).toBe("one");
    expect(blockPosAt(doc, textStart(doc, "আমার শিরোনাম"))).toBe(5);
  });

  test("text in a list picks the item, not the list", () => {
    const doc = docOf(bullets("a", ["b", bullets("b1", "b2")]));
    expect(doc.nodeAt(posOf(doc, "a"))?.type.name).toBe("listItem");
    expect(doc.nodeAt(posOf(doc, "b"))?.textContent).toBe("bb1b2");
    expect(doc.nodeAt(posOf(doc, "b2"))?.textContent).toBe("b2");
  });

  test("the title of a toggle picks the toggle, its content picks the inner block", () => {
    const doc = docOf(toggle("title", paragraph("inside")));
    expect(doc.nodeAt(posOf(doc, "title"))?.type.name).toBe("details");
    expect(doc.nodeAt(posOf(doc, "inside"))?.type.name).toBe("paragraph");
  });

  test("text in a column picks the block in that column", () => {
    const doc = docOf(columns([paragraph("left")], [paragraph("right")]));
    expect(drawAt(doc, posOf(doc, "right"))).toBe("right");
  });

  test("a cell picks the whole table and a quote line the whole quote", () => {
    const doc = docOf(sampleTable(), quote("q1", "q2"));
    expect(doc.nodeAt(posOf(doc, "d"))?.type.name).toBe("table");
    expect(doc.nodeAt(posOf(doc, "q2"))?.type.name).toBe("blockquote");
  });

  test("a place between blocks picks the next one, the end picks the last one", () => {
    const doc = docOf(paragraph("one"), bullets("item"), image("p.png"));
    expect(doc.nodeAt(blockPosAt(doc, 5)!)?.type.name).toBe("listItem");
    expect(doc.nodeAt(blockPosAt(doc, doc.content.size)!)?.type.name).toBe("attachment");
  });

  test("a position outside the page is pulled back in", () => {
    const doc = docOf(paragraph("only"));
    expect(blockPosAt(doc, 999)).toBe(0);
    expect(blockPosAt(doc, -4)).toBe(0);
  });
});

describe("the blocks a reader sees, from top to bottom", () => {
  const doc = docOf(
    paragraph("p"),
    bullets(["a", bullets("a1")], "b"),
    toggle("t", paragraph("t1")),
    columns([paragraph("l")], [paragraph("r")]),
    sampleTable(),
    callout("c"),
    divider,
  );
  const names = (positions: number[]) => positions.map((pos) => doc.nodeAt(pos)!.firstChild?.textContent || doc.nodeAt(pos)!.textContent || doc.nodeAt(pos)!.type.name);

  test("lists give items, columns give what is in them, tables are one block", () => {
    expect(names(visibleBlocks(doc))).toEqual(["p", "a", "a1", "b", "t", "t1", "l", "r", "h1h2", "c", "horizontalRule"]);
  });

  test("the content of a closed toggle is skipped", () => {
    const closed = posOf(doc, "t");
    expect(names(visibleBlocks(doc, (pos) => pos === closed))).not.toContain("t1");
  });
});

describe("edgeBlock", () => {
  test("goes through a list to its first or last item", () => {
    const doc = docOf(bullets("a", "b"));
    expect(edgeBlock(doc, 0, "first")).toBe(posOf(doc, "a"));
    expect(edgeBlock(doc, 0, "last")).toBe(posOf(doc, "b"));
  });
});
