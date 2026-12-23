import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DatabaseRow, ViewKind } from "../../../lib/types";
import { listColumns } from "../model/field-ref";
import { FIELDS, makeRow } from "../model/test-fixtures";
import { parseViewConfig } from "../model/view-config";
import { VIEWS } from "./index";

const columns = listColumns(FIELDS);
const ROWS = [
  makeRow(10, "<img src=x onerror=alert(1)>", { status: "doing", date: "2026-12-10", preview: "<b>bold</b> text", values: { 2: "1200", 3: "1" } }),
  makeRow(11, "বাংলা শিরোনাম"),
];

function draw(kind: ViewKind, rows: DatabaseRow[] = ROWS, config: object = {}, locked = false) {
  const view = { id: 5, database_id: 1, name: "V", kind, config: "{}", position: 0 };
  return renderToStaticMarkup(
    createElement(VIEWS[kind], {
      databaseId: 1,
      view,
      config: parseViewConfig(JSON.stringify({ order: ["title", "status", "f:2"], ...config }), columns, kind),
      columns,
      rows,
      today: "2026-12-24",
      locked,
      inline: false,
      createdRowId: null,
      onCreatedShown: () => undefined,
      onConfig: () => undefined,
      onNewRow: async () => null,
      onFilterBy: () => undefined,
    }),
  );
}

const count = (html: string, text: string) => html.split(text).length - 1;
const many = Array.from({ length: 1200 }, (_, index) => makeRow(index + 1, `Row ${index}`, { date: "2026-12-10" }));

describe.each(["board", "calendar", "gallery", "list"] as const)("%s view", (kind) => {
  test("user text stays text", () => {
    const html = draw(kind);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>bold</b>");
    expect(html).toContain("বাংলা শিরোনাম");
  });

  test("copes with no rows and very many rows", () => {
    expect(draw(kind, []).length).toBeGreaterThan(0);
    expect(count(draw(kind, many), "data-row-id=")).toBeLessThan(250);
  });
});

describe("board view", () => {
  test("shows a column per status with counts and a New button", () => {
    const html = draw("board");
    for (const text of ["No Status", "To do", "In progress", "Done", "Group by", "New"]) expect(html).toContain(text);
    expect(html).toContain("1200");
  });

  test("a hidden group is listed to bring back", () => {
    const html = draw("board", ROWS, { hiddenGroups: ["status:done"] });
    expect(html).toContain("Show Done");
  });

  test("a locked database cannot hide or fold groups", () => {
    const html = draw("board", ROWS, {}, true);
    expect(html).not.toContain("Hide ");
    expect(html).not.toContain("Fold ");
  });
});

describe("calendar view", () => {
  test("shows the month, the chips, a tray and more", () => {
    const html = draw("calendar", [...ROWS, ...many.slice(20, 25)]);
    for (const text of ["2026", "Today", "Previous month", "Next month", "No date (1)", "+3 more"]) expect(html).toContain(text);
  });
});

describe("gallery view", () => {
  test("offers three card sizes and shows the text preview", () => {
    const html = draw("gallery", ROWS, { cardSize: "small" });
    for (const text of ["Small", "Medium", "Large", 'data-size="small"', "bold"]) expect(html).toContain(text);
  });
});

describe("list view", () => {
  test("draws one line per row with its properties", () => {
    const html = draw("list");
    expect(count(html, "data-row-id=")).toBe(2);
    expect(html).toContain("In progress");
  });
});
