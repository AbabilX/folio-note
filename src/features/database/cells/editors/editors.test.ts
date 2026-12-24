import { describe, expect, test } from "bun:test";
import { findByType } from "../../../../lib/testing/element-tree";
import type { FieldOption } from "../../../../lib/types";
import { findColumn, listColumns, type FieldRef } from "../../model/field-ref";
import { FIELDS, makeOption, makeRow } from "../../model/test-fixtures";
import { OptionEditor } from "./option-editor";
import { StatusEditor } from "./status-editor";

const columns = listColumns(FIELDS);

function open(ref: FieldRef, values: Record<number, string>, options?: FieldOption[]) {
  const log: string[] = [];
  const column = { ...findColumn(columns, ref)!, ...(options && { options }) };
  const row = makeRow(1, "Row", { values, status: "todo" });
  const props = {
    row,
    column,
    draft: null,
    today: "2026-12-24",
    onSave: (value: string | null) => void log.push(`save ${value}`),
    onDone: () => undefined,
    onSaveOptions: (next: FieldOption[]) => void log.push(`options ${next.map(({ id, name }) => `${id}:${name}`).join(" ")}`),
  };
  const picker = findByType(ref === "status" ? StatusEditor(props) : OptionEditor(props), "ChoicePicker")!.props;
  return { log, picker };
}

describe("choosing a value", () => {
  test("a select keeps one option and can be emptied", () => {
    const { log, picker } = open("f:3", { 3: "1" });
    expect(picker.chosen).toEqual(["1"]);
    picker.onToggle("2");
    picker.onToggle("1");
    expect(log).toEqual(["save 2", "save null"]);
  });

  test("a multi select adds, removes and keeps the order", () => {
    const { log, picker } = open("f:4", { 4: "[2]" });
    picker.onToggle("1");
    picker.onToggle("2");
    expect(log).toEqual(["save [2,1]", "save null"]);
  });

  test("a new option is saved on the field first, then on the row", () => {
    const { log, picker } = open("f:3", {});
    picker.onCreate(" Urgent ");
    const id = log[1].replace("save ", "");
    expect(log).toEqual([`options 1:High 2:Low ${id}:Urgent`, `save ${id}`]);
    expect(Number(id)).toBeGreaterThan(2);
  });

  test("a full list offers no new option", () => {
    const full = Array.from({ length: 100 }, (_, index) => makeOption(index + 1, `Option ${index}`));
    expect(open("f:3", {}, full).picker.onCreate).toBeUndefined();
  });

  test("a status can be changed and removed", () => {
    const { log, picker } = open("status", {});
    picker.onToggle("done");
    picker.onToggle("todo");
    expect(log).toEqual(["save done", "save null"]);
  });
});
