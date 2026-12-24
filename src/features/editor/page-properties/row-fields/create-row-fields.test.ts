import { describe, expect, test } from "bun:test";
import type { RowFields } from "../../../../lib/types";
import { makeField, makeOption, makeRow } from "../../../database/model/test-fixtures";
import { createRowFields } from "./create-row-fields";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

function fakeRow() {
  const log: string[] = [];
  const errors: string[] = [];
  let shown: RowFields | null = null;
  let isRow = true;
  let refusal = "";
  const stored: RowFields = { database: makeRow(1, "Trips").node, fields: [makeField(1, "text"), makeField(3, "select", "Priority", [makeOption(1, "High")])], values: { 1: "old" } };

  async function write(name: string, apply: () => void) {
    log.push(name);
    if (refusal) throw refusal;
    apply();
  }

  const row = createRowFields({
    pageId: 10,
    calls: {
      rowFields: async () => (isRow ? structuredClone(stored) : null),
      setValue: (_page, fieldId, value) =>
        write(`value ${fieldId} ${value}`, () => {
          if (value === null) delete stored.values[fieldId];
          else stored.values[fieldId] = value;
        }),
      updateField: async (id, name, options) => {
        await write(`field ${id} ${options.length}`, () => void Object.assign(stored.fields.find((field) => field.id === id)!, { name, options }));
        return stored.fields.find((field) => field.id === id)!;
      },
    },
    onChange: (next) => (shown = next),
    onError: (error) => errors.push(String(error)),
    onSaved: () => log.push("saved"),
  });
  return { row, log, errors, stored, shown: () => shown, leave: () => (isRow = false), refuse: (message: string) => (refusal = message) };
}

describe("the fields of a row", () => {
  test("a change shows at once, is written and then told to the table", async () => {
    const { row, log, stored, shown } = fakeRow();
    await row.load();
    row.setValue(1, "new");
    expect(shown()?.values[1]).toBe("new");
    expect(log).toEqual([]);
    await settle();
    expect(stored.values[1]).toBe("new");
    expect(log).toEqual(["value 1 new", "saved"]);
    row.setValue(1, null);
    expect(shown()?.values).toEqual({});
  });

  test("a new option is stored before the value that uses it", async () => {
    const { row, log, shown } = fakeRow();
    await row.load();
    row.setOptions(3, [makeOption(1, "High"), makeOption(2, "Low")]);
    row.setValue(3, "2");
    expect(shown()?.fields[1].options).toHaveLength(2);
    await settle();
    expect(log.filter((line) => line !== "saved")).toEqual(["field 3 2", "value 3 2"]);
  });

  test("a refused change goes back and is told", async () => {
    const { row, errors, shown, refuse } = fakeRow();
    await row.load();
    refuse("This page is locked in Folio Note");
    row.setValue(1, "new");
    await settle();
    expect(shown()?.values[1]).toBe("old");
    expect(errors).toEqual(["This page is locked in Folio Note"]);
  });

  test("a page that leaves the database has no fields", async () => {
    const { row, shown, leave } = fakeRow();
    await row.load();
    leave();
    await row.load();
    expect(shown()).toBeNull();
  });
});
