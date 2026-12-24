import { describe, expect, test } from "bun:test";
import { TextSelection } from "@tiptap/pm/state";
import { paragraph } from "../table/headless-editor";
import { hostOf } from "./block-hosts";
import { databaseBlocks, databaseDecorations } from "./database-block-plugin";
import { databaseLine, databaseState } from "./sample-database-state";

describe("database blocks", () => {
  test("typing and new lines elsewhere keep the list and the keys", () => {
    const state = databaseState(paragraph("a"), databaseLine());
    const before = databaseBlocks(state);
    const typed = state.apply(state.tr.insertText("hello ", 1));
    const longer = typed.apply(typed.tr.insert(0, state.schema.nodes.paragraph.create()));
    expect(databaseBlocks(longer)).toEqual(before);
    expect(before).toEqual([{ key: "database:4:0", databaseId: 4, viewId: null, title: "Trips" }]);
  });

  test("each block is a widget right before its paragraph", () => {
    const drawn = databaseDecorations(databaseState(paragraph("a"), databaseLine()), {}).find();
    expect(drawn.map(({ from, to }) => [from, to])).toEqual([[3, 3], [3, 10]]);
    expect(drawn[0].spec.key).toBe("database:4:0");
  });

  test("every event inside stays with the database, only dropped files go to the page", () => {
    const [widget] = databaseDecorations(databaseState(databaseLine()), {}).find();
    const drag = (...types: string[]) => ({ type: "drop", dataTransfer: { types } });
    for (const event of [{ type: "keydown" }, { type: "mousedown" }, { type: "copy" }, drag("text/plain")]) expect(widget.spec.stopEvent(event)).toBe(true);
    expect(widget.spec.stopEvent(drag("Files"))).toBe(false);
  });

  test("the source shows while the cursor is in it", () => {
    const state = databaseState(paragraph("a"), databaseLine());
    const classOf = (position: number) => {
      const moved = state.apply(state.tr.setSelection(TextSelection.create(state.doc, position)));
      return (databaseDecorations(moved, {}).find()[1] as unknown as { type: { attrs: { class: string } } }).type.attrs.class;
    };
    expect(classOf(1)).toBe("database-source");
    expect(classOf(6)).toBe("database-source is-editing");
  });
});

describe("hostOf", () => {
  const create = () => ({}) as HTMLElement;

  test("a block keeps its element, another block or editor gets its own", () => {
    const [first, second] = [{}, {}];
    const host = hostOf(first, "database:4:0", create);
    expect(hostOf(first, "database:4:0", create)).toBe(host);
    expect(hostOf(first, "database:4:1", create)).not.toBe(host);
    expect(hostOf(second, "database:4:0", create)).not.toBe(host);
  });
});
