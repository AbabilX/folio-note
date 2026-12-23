import { describe, expect, test } from "bun:test";
import type { Space } from "../types";
import { neighbourIndex, reorderSpaces } from "./space-order";

function space(id: number): Space {
  return { id, name: `S${id}`, icon: "", position: id, theme: "" };
}

const spaces = [space(1), space(2), space(3)];
const idsOf = (list: Space[]) => list.map((item) => item.id);

describe("reorderSpaces", () => {
  test("moves a space to the front", () => {
    expect(idsOf(reorderSpaces(spaces, 3, 0))).toEqual([3, 1, 2]);
  });

  test("moves a space down the list", () => {
    expect(idsOf(reorderSpaces(spaces, 1, 1))).toEqual([2, 1, 3]);
  });

  test("clamps an index past the end", () => {
    expect(idsOf(reorderSpaces(spaces, 1, 99))).toEqual([2, 3, 1]);
  });

  test("clamps a negative index to the front", () => {
    expect(idsOf(reorderSpaces(spaces, 3, -4))).toEqual([3, 1, 2]);
  });

  test("renumbers positions from zero", () => {
    expect(reorderSpaces(spaces, 3, 0).map((item) => item.position)).toEqual([0, 1, 2]);
  });

  test("leaves the list alone for an unknown id", () => {
    expect(reorderSpaces(spaces, 99, 0)).toBe(spaces);
  });

  test("does not change the input list", () => {
    reorderSpaces(spaces, 3, 0);
    expect(idsOf(spaces)).toEqual([1, 2, 3]);
  });
});

describe("neighbourIndex", () => {
  test("gives the slot one step up", () => {
    expect(neighbourIndex(spaces, 2, -1)).toBe(0);
  });

  test("gives the slot one step down", () => {
    expect(neighbourIndex(spaces, 2, 1)).toBe(2);
  });

  test("gives null at the top", () => {
    expect(neighbourIndex(spaces, 1, -1)).toBeNull();
  });

  test("gives null at the bottom", () => {
    expect(neighbourIndex(spaces, 3, 1)).toBeNull();
  });

  test("gives null for an unknown id", () => {
    expect(neighbourIndex(spaces, 99, 1)).toBeNull();
  });
});
