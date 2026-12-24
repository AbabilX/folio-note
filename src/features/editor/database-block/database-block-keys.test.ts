import { describe, expect, test } from "bun:test";
import { TextSelection } from "@tiptap/pm/state";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { databaseBeside } from "./database-block-keys";
import { databaseLine } from "./sample-database-state";

function beside(key: string, cursor: number) {
  const { state } = headlessEditor(paragraph("ab"), databaseLine(), paragraph("cd"));
  return databaseBeside(state.apply(state.tr.setSelection(TextSelection.create(state.doc, cursor))), key, () => true);
}

describe("keys next to a database block", () => {
  test("Backspace at the start and Delete at the end reach the block, not its hidden text", () => {
    expect(beside("Backspace", 12)).toBe(4);
    expect(beside("Delete", 3)).toBe(4);
  });

  test("arrows step onto the block", () => {
    expect(["ArrowUp", "ArrowLeft"].map((key) => beside(key, 12))).toEqual([4, 4]);
    expect(["ArrowDown", "ArrowRight"].map((key) => beside(key, 3))).toEqual([4, 4]);
  });

  test("inside the text and next to other blocks nothing changes", () => {
    expect(beside("Backspace", 13)).toBeNull();
    expect(beside("Delete", 2)).toBeNull();
    expect(beside("ArrowUp", 1)).toBeNull();
    expect(beside("Delete", 14)).toBeNull();
    expect(beside("a", 12)).toBeNull();
  });

  test("up and down wait for the first and last line of the text", () => {
    const { state } = headlessEditor(paragraph("ab"), databaseLine());
    expect(databaseBeside(state.apply(state.tr.setSelection(TextSelection.create(state.doc, 1))), "ArrowDown", () => false)).toBeNull();
  });
});
