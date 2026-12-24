import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DatabaseRow, DatabaseSnapshot, DatabaseViewInfo } from "../../lib/types";
import { DatabaseBody } from "./database-body";
import { FIELDS, makeRow } from "./model/test-fixtures";

const view: DatabaseViewInfo = { id: 5, database_id: 1, name: "All", kind: "table", config: "{}", position: 0 };
const ROWS = [
  makeRow(10, "<img src=x onerror=alert(1)>", { status: "doing", tags: ["বাংলা ট্যাগ"], url: "https://a.com/x", values: { 1: "<b>x</b>", 2: "1200.5", 3: "1", 4: "[1,2]", 6: "1" } }),
  makeRow(11, "Untitled"),
];

function draw(change: Partial<DatabaseSnapshot> = {}, props: { locked?: boolean; inline?: boolean; viewId?: number | null } = {}) {
  const snapshot: DatabaseSnapshot = { node: makeRow(1, "Trips").node, fields: FIELDS, views: [view], rows: ROWS, ...change };
  return renderToStaticMarkup(createElement(DatabaseBody, { databaseId: 1, snapshot, locked: false, inline: false, ...props }));
}

const count = (html: string, text: string) => html.split(text).length - 1;

describe("a table view", () => {
  test("is a grid with a header, rows and cells", () => {
    const html = draw();
    expect(html).toContain('role="grid"');
    expect(html).toContain('aria-rowcount="3"');
    expect(html).toContain('aria-rowindex="2"');
    expect(count(html, 'role="columnheader"')).toBe(13);
    expect(count(html, 'aria-readonly="true"')).toBe(2);
    expect(html).toContain("1200.5");
    expect(html).toContain("In progress");
  });

  test("user text stays text", () => {
    const html = draw();
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>x</b>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });

  test("only the rows in view are drawn when there are many", () => {
    const rows = Array.from({ length: 5000 }, (_, index) => makeRow(index + 1, `Row ${index}`));
    const html = draw({ rows });
    expect(html).toContain('aria-rowcount="5001"');
    expect(count(html, "data-row=")).toBeLessThan(60);
  });

  test("a locked database has no buttons that change it, but still takes rows", () => {
    const html = draw({}, { locked: true });
    for (const name of ["Add property", "Add a view", ">Filter<", ">Sort<", "db-resize"]) expect(html).not.toContain(name);
    expect(html).toContain('aria-label="New row"');
    expect(html).toContain('aria-label="Search in this view"');
  });

  test("a locked row is read only and says so", () => {
    const row = makeRow(12, "Fixed");
    row.node.locked = true;
    const html = draw({ rows: [row], fields: [] });
    expect(count(html, 'aria-readonly="true"')).toBe(6);
    expect(html).toContain('title="Locked"');
  });

  test("filters and sorts in use are named above the rows", () => {
    const config = { filters: [{ id: 1, field: "status", op: "is", value: "done" }], sorts: [{ field: "f:2", direction: "desc" }] };
    const html = draw({ views: [{ ...view, config: JSON.stringify(config) }] });
    expect(html).toContain("Status is Done");
    expect(html).toContain("Sorted by Cost, descending");
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain("No rows match.");
  });

  test("a damaged config still draws the table", () => {
    const html = draw({ views: [{ ...view, config: '{"order":5,"filters":[null],"widths":{"title":"x"}' }] });
    expect(count(html, "data-row=")).toBe(2);
  });
});

describe("other states", () => {
  test("a new database offers quick starts", () => {
    const html = draw({ fields: [], rows: [] });
    for (const name of ["Tasks tracker", "Reading list", "Project plan", "Empty"]) expect(html).toContain(name);
    expect(html).not.toContain('role="grid"');
    expect(draw({ fields: [], rows: [] }, { locked: true })).toContain('role="grid"');
  });

  test("tabs show every view in order, the first one open", () => {
    const html = draw({ views: [{ ...view, id: 6, name: "Second", kind: "board", position: 2 }, view] });
    expect(html.indexOf(">All<")).toBeLessThan(html.indexOf(">Second<"));
    expect(count(html, 'aria-selected="true"')).toBe(1);
  });

  test("an inline block opens its own view, the first one when that is gone", () => {
    const views = [view, { ...view, id: 6, name: "Second", position: 2 }];
    const openTab = (viewId: number | null) => /aria-selected="true"[^>]*title="([^"]+)"/.exec(draw({ views }, { inline: true, viewId }))?.[1];
    expect([6, 99, null].map(openTab)).toEqual(["Second", "All", "All"]);
  });

  test("a database without a view can get one", () => {
    expect(draw({ views: [] })).toContain("Add a table");
  });

  test("no rows at all still shows the header and New", () => {
    const rows: DatabaseRow[] = [];
    const html = draw({ rows });
    expect(html).toContain('role="columnheader"');
    expect(html).not.toContain("No rows match.");
  });
});
