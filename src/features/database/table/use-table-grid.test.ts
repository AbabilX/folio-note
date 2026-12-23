import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { KeyboardEvent, MouseEvent } from "react";
import { installAppWindow, settle } from "../../../lib/testing/fake-app-window";
import { runHooks } from "../../../lib/testing/hook-runner";
import type { DatabaseRow } from "../../../lib/types";
import { listColumns } from "../model/field-ref";
import { FIELDS, makeRow } from "../model/test-fixtures";
import { useDatabaseStore } from "../store";
import { useTableGrid } from "./use-table-grid";

const DATABASE = 1;
const columns = listColumns(FIELDS).filter(({ ref }) => ["title", "status", "f:6"].includes(ref));
const listeners = new Map<string, (event: unknown) => void>();
const gridElement = { focus: () => undefined, querySelector: () => null };
const savedDocument = globalThis.document;
let restoreWindow = () => undefined as unknown;
let writes: string[] = [];
let rows: DatabaseRow[] = [];

beforeEach(async () => {
  writes = [];
  rows = [makeRow(10, "One"), makeRow(11, "Two"), makeRow(12, "Fixed")];
  rows[2].node.locked = true;
  globalThis.document = {
    activeElement: gridElement,
    addEventListener: (name: string, listener: (event: unknown) => void) => listeners.set(name, listener),
    removeEventListener: () => undefined,
  } as unknown as Document;
  restoreWindow = installAppWindow({
    get_database: () => ({ node: makeRow(DATABASE, "Trips").node, fields: FIELDS, views: [], rows }),
    set_row_value: ({ pageId, fieldId, value }) => void writes.push(`${pageId} f:${fieldId} ${value}`),
    set_page_properties: ({ id, pageId, change }) => void writes.push(`${id ?? pageId} ${JSON.stringify(change)}`),
  });
  useDatabaseStore.getState().open(DATABASE);
  await settle();
});

afterEach(() => {
  useDatabaseStore.getState().close(DATABASE);
  globalThis.document = savedDocument;
  restoreWindow();
});

function setup() {
  const gridRef = { current: gridElement as unknown as HTMLElement };
  const render = runHooks(() => useTableGrid({ databaseId: DATABASE, gridRef, rows, columns, today: "2026-12-24" }));
  render();
  const press = (key: string, more = {}) => {
    let stopped = false;
    const nativeEvent = { key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, isComposing: false, keyCode: 0, ...more };
    render().gridProps.onKeyDown({ target: gridElement, currentTarget: gridElement, nativeEvent, preventDefault: () => (stopped = true), stopPropagation: () => undefined } as unknown as KeyboardEvent);
    return stopped;
  };
  const click = (rowId: number, ref: string, more = {}) => {
    const found: Record<string, unknown> = { "[data-row]": { dataset: { row: String(rowId) } }, "[data-ref]": { dataset: { ref } } };
    render().gridProps.onClick({ target: { closest: (selector: string) => found[selector] ?? null }, shiftKey: false, ...more } as unknown as MouseEvent);
  };
  return { render, press, click };
}

describe("working in the table", () => {
  test("a click edits, Escape keeps the cell selected and arrows go on from there", () => {
    const { render, click, press } = setup();
    click(10, "title");
    expect(render().cursor).toMatchObject({ editing: true, active: { rowId: 10, ref: "title" }, draft: null });
    render().finishEditing({ rowId: 10, ref: "title" }, "stay");
    expect(render().cursor.editing).toBe(false);
    expect(press("ArrowDown")).toBe(true);
    expect(render().cursor.active).toEqual({ rowId: 11, ref: "title" });
  });

  test("typing starts a new value, Enter in the editor goes down and Tab goes right", () => {
    const { render, press } = setup();
    press("ArrowDown");
    press("H");
    expect(render().cursor).toMatchObject({ editing: true, draft: "H" });
    render().finishEditing({ rowId: 10, ref: "title" }, "down");
    expect(render().cursor).toMatchObject({ editing: false, active: { rowId: 11, ref: "title" } });
    render().finishEditing({ rowId: 11, ref: "title" }, "right");
    expect(render().cursor.active).toEqual({ rowId: 11, ref: "status" });
  });

  test("a click and Space both flip a checkbox", async () => {
    const { click, press } = setup();
    click(10, "f:6");
    press("ArrowDown");
    press(" ");
    await settle();
    expect(writes).toEqual(["10 f:6 1", "11 f:6 1"]);
  });

  test("a locked row can be selected but not edited, cleared or flipped", async () => {
    const { render, click, press } = setup();
    click(12, "title");
    expect(render().cursor).toMatchObject({ editing: false, active: { rowId: 12, ref: "title" } });
    click(12, "f:6");
    press("Backspace");
    await settle();
    expect(writes).toEqual([]);
  });

  test("Shift+click selects a block and copy gives tab separated text", () => {
    const { render, click, press } = setup();
    press("ArrowDown");
    click(11, "status", { shiftKey: true });
    render();
    let copied = "";
    listeners.get("copy")!({ type: "copy", clipboardData: { setData: (_type: string, text: string) => (copied = text) }, preventDefault: () => undefined, stopPropagation: () => undefined });
    expect(copied).toBe("One\t\nTwo\t");
  });

  test("paste writes every value that fits", async () => {
    const { render, press } = setup();
    press("ArrowDown");
    press("ArrowRight");
    render();
    listeners.get("paste")!({ type: "paste", clipboardData: { getData: () => "Done\tyes\nlater\tno" }, preventDefault: () => undefined, stopPropagation: () => undefined });
    await settle();
    expect(writes).toEqual(['10 {"status":"done"}', "10 f:6 1"]);
  });

  test("keys typed inside an editor are left alone", () => {
    const { render } = setup();
    render().gridProps.onKeyDown({ target: {}, currentTarget: gridElement } as unknown as KeyboardEvent);
    expect(render().cursor.active).toBeNull();
  });
});
