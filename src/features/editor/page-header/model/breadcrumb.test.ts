import { describe, expect, test } from "bun:test";
import { makeNode } from "../../../sidebar/tree/test-nodes";
import { collapseCrumbs, pathTo } from "./breadcrumb";

const nodes = [
  makeNode(1, null, 0, { kind: "folder", title: "Work" }),
  makeNode(2, 1, 0, { title: "Plans" }),
  makeNode(3, 2, 0, { title: "2026" }),
];

describe("breadcrumb", () => {
  test("lists the path from the top to the page", () => {
    expect(pathTo(nodes, 3).map((node) => node.title)).toEqual(["Work", "Plans", "2026"]);
    expect(pathTo(nodes, 99)).toEqual([]);
  });

  test("short paths stay whole", () => {
    expect(collapseCrumbs([1, 2, 3], 4)).toEqual([1, 2, 3]);
  });

  test("long paths keep the first and the last two, with a gap marker", () => {
    expect(collapseCrumbs([1, 2, 3, 4, 5, 6], 4)).toEqual([1, null, 5, 6]);
  });
});
