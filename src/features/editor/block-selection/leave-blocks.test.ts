import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { databaseLine } from "../database-block/sample-database-state";
import { leaveBlocks, selectTextOfBlocks } from "./leave-blocks";
import { showPick } from "./block-selection-plugin";
import { bullets, code, columns, divider, draw, image, liveState, paragraph, pickOf, quote, sampleTable, toggle } from "./sample-blocks";

function leave(blocks: JSONContent[], pick: string | number, edge: "start" | "end" = "end") {
  const state = liveState(...blocks);
  const wanted = typeof pick === "number" ? { anchor: pick, head: pick } : pickOf(state.doc, pick);
  const { doc, selection } = leaveBlocks(state.apply(showPick(state.tr, wanted)), edge)!;
  return { text: selection.$from.parent.textContent, offset: selection.$from.parentOffset, empty: selection.empty, page: draw(doc) };
}

describe("going back to typing", () => {
  test("lands at the end or start of the block", () => {
    expect(leave([paragraph("abc")], "abc")).toMatchObject({ text: "abc", offset: 3, empty: true });
    expect(leave([paragraph("বাংলা")], "বাংলা")).toMatchObject({ offset: 5 });
    expect(leave([paragraph("abc")], "abc", "start")).toMatchObject({ offset: 0 });
    expect(leave([code("x")], "x")).toMatchObject({ text: "x", offset: 1 });
  });

  test("uses the own line of an item and the title of a toggle", () => {
    expect(leave([bullets(["a", bullets("a1")])], "a")).toMatchObject({ text: "a", offset: 1 });
    expect(leave([toggle("title", paragraph("x"))], "title")).toMatchObject({ text: "title", offset: 5 });
  });

  test("uses the last text in a quote, a table and a column layout", () => {
    expect(leave([quote("q1", "q2")], "q1")).toMatchObject({ text: "q2", offset: 2 });
    expect(leave([sampleTable()], "h1")).toMatchObject({ text: "d", offset: 1 });
    expect(leave([columns([paragraph("l")], [paragraph("r")])], 0)).toMatchObject({ text: "r" });
  });

  test("a picture or divider gets a new line below and is kept", () => {
    expect(leave([image("i"), paragraph("p")], 0)).toMatchObject({ text: "", offset: 0, page: "image:i _ p" });
    expect(leave([divider], 0)).toMatchObject({ page: "--- _" });
  });

  test("a live database gets a new line below, its link is never typed into", () => {
    expect(leave([databaseLine(), paragraph("p")], 0)).toMatchObject({ text: "", offset: 0, page: "Trips _ p" });
  });
});

describe("selecting the text of picked blocks", () => {
  test("covers the first to the last letter", () => {
    const state = liveState(paragraph("a"), bullets("b", "c"), paragraph("d"));
    const tr = selectTextOfBlocks(state.apply(showPick(state.tr, pickOf(state.doc, "a", "b"))))!;
    expect(tr.doc.textBetween(tr.selection.from, tr.selection.to, "|")).toBe("a|b|c");
  });

  test("blocks without text give nothing", () => {
    const state = liveState(divider);
    expect(selectTextOfBlocks(state.apply(showPick(state.tr, { anchor: 0, head: 0 })))).toBeNull();
  });
});
