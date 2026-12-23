import { describe, expect, test } from "bun:test";
import type { FieldKind, FieldOption, ViewKind } from "../../../lib/types";
import { shownColumns } from "../model/column-visibility";
import { listColumns } from "../model/field-ref";
import { makeField } from "../model/test-fixtures";
import { parseViewConfig } from "../model/view-config";
import { applyQuickStart } from "./apply-quick-start";
import { QUICK_STARTS } from "./quick-starts";

function fakeStore(failAt = "") {
  const fields = new Map<number, ReturnType<typeof makeField>>();
  const views: { kind: ViewKind; name: string; config: string }[] = [];
  return {
    fields,
    views,
    addField: async (name: string, kind: FieldKind) => {
      if (name === failAt) return null;
      const field = makeField(fields.size + 1, kind, name);
      fields.set(field.id, field);
      return field;
    },
    setOptions: async (fieldId: number, name: string, options: FieldOption[]) => void fields.set(fieldId, { ...fields.get(fieldId)!, name, options }),
    changeFirstView: async (name: string, config: string) => void views.push({ kind: "table", name, config }),
    addView: async (kind: ViewKind, name: string, config: string) => void views.push({ kind, name, config }),
  };
}

describe("quick starts", () => {
  test("Empty only leaves a tidy table", async () => {
    const store = fakeStore();
    await applyQuickStart(QUICK_STARTS.find(({ id }) => id === "empty")!, store);
    expect(store.fields.size).toBe(0);
    expect(store.views.map(({ name }) => name)).toEqual(["Table"]);
    expect(store.views[0].config).not.toBe("{}");
  });

  for (const start of QUICK_STARTS) {
    test(`${start.name}: every view shows what it names`, async () => {
      const store = fakeStore();
      await applyQuickStart(start, store);
      const columns = listColumns([...store.fields.values()]);
      expect(store.views).toHaveLength(start.views.length);
      start.views.forEach((view, index) => {
        const config = parseViewConfig(store.views[index].config, columns, view.kind);
        expect(shownColumns(columns, config).map(({ label }) => label)).toEqual(view.shown);
      });
    });
  }

  test("options have their own ids and colours", async () => {
    const store = fakeStore();
    await applyQuickStart(QUICK_STARTS.find(({ id }) => id === "tasks")!, store);
    const priority = [...store.fields.values()].find(({ name }) => name === "Priority")!;
    expect(priority.options.map(({ id, name }) => [id, name])).toEqual([[1, "High"], [2, "Medium"], [3, "Low"]]);
  });

  test("it stops when a field could not be made", async () => {
    const store = fakeStore("Priority");
    await applyQuickStart(QUICK_STARTS.find(({ id }) => id === "tasks")!, store);
    expect(store.views).toHaveLength(0);
  });
});
