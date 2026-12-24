import { afterEach, describe, expect, test } from "bun:test";
import { filterSlashItems, SLASH_ITEMS } from "./slash-items";
import { useSlashStore } from "./slash-store";

const show = (query: string) => useSlashStore.getState().show(filterSlashItems(query), null, () => undefined, "editor", query);

afterEach(() => useSlashStore.getState().hide());

describe("the slash menu", () => {
  test("headings show until something is typed", () => {
    show("");
    expect(useSlashStore.getState().searching).toBe(false);
    show("hea");
    expect(useSlashStore.getState().searching).toBe(true);
    show(" ");
    expect(useSlashStore.getState().searching).toBe(false);
  });

  test("other results start at the first one, the same results keep the place", () => {
    show("columns");
    useSlashStore.getState().handleKey("ArrowDown");
    show("column");
    expect(useSlashStore.getState().selected).toBe(1);
    show("latex");
    expect(useSlashStore.getState().selected).toBe(0);
  });

  test("the keys reach the last item and come around", () => {
    show("");
    useSlashStore.getState().handleKey("ArrowUp");
    expect(useSlashStore.getState().selected).toBe(SLASH_ITEMS.length - 1);
    useSlashStore.getState().handleKey("ArrowDown");
    expect(useSlashStore.getState().selected).toBe(0);
  });
});
