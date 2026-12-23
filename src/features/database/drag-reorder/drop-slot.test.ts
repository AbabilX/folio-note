import { expect, test } from "bun:test";
import { indexAfterDrop, slotAt } from "./drop-slot";

test("the half of the item under the pointer decides the slot", () => {
  expect(slotAt(2, 104, 100, 20)).toBe(2);
  expect(slotAt(2, 116, 100, 20)).toBe(3);
});

test("a slot becomes the index after the item left its old place", () => {
  expect(indexAfterDrop(0, 3)).toBe(2);
  expect(indexAfterDrop(3, 1)).toBe(1);
  expect(indexAfterDrop(2, 2)).toBe(2);
  expect(indexAfterDrop(2, 3)).toBe(2);
});
