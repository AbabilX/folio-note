import { describe, expect, test } from "bun:test";
import { blockRange } from "../block-selection/block-range";
import { liveState, paragraph, pickOf, sampleTable, toggle } from "../block-selection/sample-blocks";
import { menuActions } from "./block-menu-actions";

const state = liveState(paragraph("a"), toggle("t", paragraph("x")), paragraph("c"));
const ids = (name: string, editable = true, head = name) => menuActions(state, blockRange(state.doc, pickOf(state.doc, name, head))!, editable).map((action) => action.id);

describe("rows of the block menu", () => {
  test("a block in the middle has every action", () => {
    expect(ids("t")).toEqual(["copy", "duplicate", "add-below", "move-up", "move-down", "delete"]);
  });

  test("the first and last block only offer the way that is left", () => {
    expect(ids("a")).not.toContain("move-up");
    expect(ids("c")).not.toContain("move-down");
    expect(ids("a", true, "c")).toEqual(["copy", "duplicate", "add-below", "delete"]);
  });

  test("a locked page can only be copied", () => {
    expect(ids("t", false)).toEqual(["copy"]);
  });

  test("every action that has a key shows it", () => {
    const actions = menuActions(state, blockRange(state.doc, pickOf(state.doc, "t"))!, true);
    expect(actions.filter((action) => !action.hint).map((action) => action.id)).toEqual(["add-below"]);
  });

  test("a table alone on the page", () => {
    const single = liveState(sampleTable());
    expect(menuActions(single, blockRange(single.doc, pickOf(single.doc, "h1"))!, true).map((action) => action.id)).toEqual(["copy", "duplicate", "add-below", "delete"]);
  });
});
