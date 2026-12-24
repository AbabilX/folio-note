import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { databaseBlocks } from "./database-block-plugin";
import { databaseLine, databaseState } from "./sample-database-state";
import { viewChoiceTransaction } from "./view-choice";

describe("the chosen view", () => {
  test("is kept in the link of that block only, outside undo", () => {
    const state = databaseState(databaseLine(), paragraph("a"), databaseLine("folio://database/4?view=2"));
    const transaction = viewChoiceTransaction(state, "database:4:1", 7)!;
    expect(databaseBlocks(state.apply(transaction)).map(({ key, viewId }) => [key, viewId])).toEqual([["database:4:0", null], ["database:4:1", 7]]);
    expect(transaction.getMeta("addToHistory")).toBe(false);
  });

  test("reads back from markdown", () => {
    const editor = headlessEditor(databaseLine());
    editor.view.dispatch(viewChoiceTransaction(editor.state, "database:4:0", 7)!);
    expect(editor.getMarkdown()).toBe("[Trips](folio://database/4?view=7)");
  });

  test("the same view or a block that is gone changes nothing", () => {
    const state = databaseState(databaseLine("folio://database/4?view=2"));
    expect(viewChoiceTransaction(state, "database:4:0", 2)).toBeNull();
    expect(viewChoiceTransaction(state, "database:9:0", 2)).toBeNull();
  });
});
