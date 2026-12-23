import { describe, expect, test } from "bun:test";
import { makeRow } from "../../../model/test-fixtures";
import { focusAfter, moveAfter } from "./board-keys";

const column = (key: string, ids: number[], folded = false) => ({ id: key, key, label: key, folded, rows: ids.map((id) => makeRow(id, "x")) });
const columns = [column("a", [1, 2, 3]), column("b", [], true), column("c", [4])];

describe("board keys", () => {
  test("arrows move the focus and skip empty columns", () => {
    expect(focusAfter(columns, { key: "a", index: 2 }, "ArrowRight")).toEqual({ key: "c", index: 0 });
    expect(focusAfter(columns, { key: "c", index: 0 }, "ArrowLeft")).toEqual({ key: "a", index: 0 });
    expect(focusAfter(columns, { key: "a", index: 0 }, "ArrowDown")).toEqual({ key: "a", index: 1 });
    expect(focusAfter(columns, { key: "a", index: 0 }, "ArrowUp")).toBeNull();
    expect(focusAfter(columns, { key: "c", index: 0 }, "ArrowRight")).toBeNull();
  });

  test("Mod arrows move the card, also into an empty column", () => {
    expect(moveAfter(columns, { key: "a", index: 1 }, "ArrowRight")).toEqual({ key: "b", index: 0 });
    expect(moveAfter(columns, { key: "a", index: 1 }, "ArrowDown")).toEqual({ key: "a", index: 2 });
    expect(moveAfter(columns, { key: "a", index: 1 }, "ArrowUp")).toEqual({ key: "a", index: 0 });
    expect(moveAfter(columns, { key: "a", index: 2 }, "ArrowDown")).toBeNull();
    expect(moveAfter(columns, { key: "a", index: 0 }, "ArrowLeft")).toBeNull();
  });
});
