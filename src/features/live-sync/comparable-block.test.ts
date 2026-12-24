import { expect, test } from "bun:test";
import { diffBlocks } from "./block-diff";
import { comparableBlock } from "./comparable-block";

const fromEditor = { type: "heading", attrs: { level: 2, id: null }, content: [{ type: "text", marks: [{ type: "bold" }], text: "লেখা" }] };
const fromAgent = { content: [{ marks: [{ type: "bold" }], text: "লেখা", type: "text" }], attrs: { level: 2 }, type: "heading" };

test("the same block written by the editor and by an agent reads the same", () => {
  expect(comparableBlock(fromAgent)).toBe(comparableBlock(fromEditor));
});

test("a real difference still shows", () => {
  expect(comparableBlock({ ...fromAgent, attrs: { level: 3 } })).not.toBe(comparableBlock(fromEditor));
  expect(comparableBlock({ type: "taskItem", attrs: { checked: false } })).not.toBe(comparableBlock({ type: "taskItem" }));
});

test("the order of marks and children matters", () => {
  expect(comparableBlock({ type: "a", content: [{ type: "b" }, { type: "c" }] })).not.toBe(comparableBlock({ type: "a", content: [{ type: "c" }, { type: "b" }] }));
});

test("an agent adding one line marks only that line", () => {
  const added = { type: "paragraph", content: [{ type: "text", text: "new" }] };
  expect(diffBlocks({ type: "doc", content: [fromEditor] }, { type: "doc", content: [fromAgent, added] })).toEqual({ changed: [1], removedAt: [] });
});
