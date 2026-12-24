import { expect, test } from "bun:test";
import { askingVerb } from "./asking-verb";
import { batchChanges } from "./batch-preview";

const titleOf = (id: number) => ({ 7: "Content plan", 9: "New video" })[id];

test("several changes read as a list, not as JSON", () => {
  const calls = [
    { tool: "add_database_field", arguments: { database_id: 7, name: "Owner", kind: "text" } },
    { tool: "set_row_values", arguments: { page_id: 9, values: { Status: "done" } } },
    { tool: "trash_node", arguments: { node_id: 9 } },
  ];
  expect(batchChanges({ calls }, titleOf)).toEqual({
    changes: [
      { kind: "edit", label: "Add field · Owner", detail: "Kind: text" },
      { kind: "edit", label: "Update row · New video", detail: "Status: done" },
      { kind: "trash", label: "Move to trash · New video", detail: "" },
    ],
    more: 0,
  });
});

test("a long list is cut and says how many are left", () => {
  const calls = Array.from({ length: 11 }, () => ({ tool: "trash_node", arguments: { node_id: 9 } }));
  const { changes, more } = batchChanges({ calls }, titleOf);
  expect([changes.length, more]).toEqual([8, 3]);
});

test("anything that is not a list of calls gives nothing", () => {
  for (const input of [null, {}, { calls: "x" }, { calls: [] }]) expect(batchChanges(input, titleOf).changes).toEqual([]);
  expect(batchChanges({ calls: [null, { tool: 5 }] }, titleOf).changes.map((change) => change.label)).toEqual(["Unknown change", "Unknown change"]);
});

test("a request says what will happen, not what happened", () => {
  expect(askingVerb("Made several changes")).toBe("Make several changes");
  expect(askingVerb("Edited lines")).toBe("Edit lines");
  expect(askingVerb("Bash")).toBe("Bash");
  expect(askingVerb("constructor x")).toBe("constructor x");
});
