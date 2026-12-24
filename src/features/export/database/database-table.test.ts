import { describe, expect, test } from "bun:test";
import type { DatabaseSnapshot, DatabaseViewInfo } from "../../../lib/types";
import { FIELDS, makeRow } from "../../database/model/test-fixtures";
import { headlessEditor, paragraph } from "../../editor/table/headless-editor";
import { docxParts } from "../docx/docx-test-helpers";
import { databaseTable } from "./database-table";
import { withDatabaseTable } from "./page-for-export";

const view = (id: number, kind: DatabaseViewInfo["kind"], config: object): DatabaseViewInfo => ({ id, database_id: 1, name: "V", kind, config: JSON.stringify(config), position: id });
const rows = [
  makeRow(10, "Rent | home", { status: "done", url: "https://a.com/x", values: { 1: "two\nlines", 2: "12.5", 3: "1", 6: "1" } }),
  makeRow(11, "Untitled", { status: "todo", date: "2026-12-30" }),
];

function markdown(change: Partial<DatabaseSnapshot>, ...description: Parameters<typeof headlessEditor>) {
  const editor = headlessEditor(...(description.length ? description : [paragraph()]));
  const snapshot: DatabaseSnapshot = { node: makeRow(1, "Trips").node, fields: FIELDS, views: [], rows, ...change };
  return editor.markdown!.serialize(withDatabaseTable(editor.getJSON(), databaseTable(snapshot, "2026-12-24"))).trim().replace(/ {2,}/g, " ").replace(/-{3,}/g, "---");
}

describe("a database in an export", () => {
  test("shows the columns, filters and order of the first table view", () => {
    const config = { order: ["title", "f:2", "status", "f:6"], hidden: ["date", "tags", "url", "edited", "f:1", "f:3", "f:4", "f:5", "f:7"], sorts: [{ field: "status", direction: "asc" }] };
    const text = markdown({ views: [view(3, "table", { hidden: [] }), view(2, "table", config), view(1, "board", {})] });
    expect(text.split("\n")).toEqual(["| Name | Cost | Status | Done |", "| --- | --- | --- | --- |", "| Untitled | | To do | |", "| Rent \\| home | 12.5 | Done | Yes |"]);
    const filtered = { ...config, filters: [{ id: 1, field: "status", op: "is", value: "done" }] };
    expect(markdown({ views: [view(1, "table", filtered)] })).not.toContain("Untitled");
  });

  test("shows every field when there is no table view", () => {
    const text = markdown({ views: [view(1, "board", {})] });
    expect(text.split("\n")[0]).toBe("| Name | Status | Date | Tags | Link | Note | Cost | Priority | Labels | Due | Done | Site | Edited |");
    expect(text).toContain("two lines");
    expect(text).toContain("[https://a.com/x](https://a.com/x)");
  });

  test("comes after the description, and alone when that is empty", () => {
    expect(markdown({}, paragraph("About"))).toMatch(/^About\n{2,}\| Name \|/);
    expect(markdown({})).toMatch(/^\| Name \|/);
  });

  test("becomes a real table in Word and in the printed page", async () => {
    const table = databaseTable({ node: rows[0].node, fields: [], views: [], rows }, "2026-12-24");
    const { body, links } = await docxParts([table]);
    expect(body.match(/<w:tr>|<w:tr /g)).toHaveLength(3);
    expect(links).toContain("https://a.com/x");
    const { schema } = headlessEditor();
    schema.nodeFromJSON({ type: "doc", content: [table] }).check();
  });

  test("user text stays text", () => {
    expect(JSON.stringify(databaseTable({ node: rows[0].node, fields: [], views: [], rows: [makeRow(1, "<b>x</b>")] }, "2026-12-24"))).toContain('"text":"<b>x</b>"');
  });
});

describe("a database on paper", () => {
  const paperRows = [makeRow(10, "Rent", { status: "done", date: "2026-12-05", values: { 2: "12.5" } }), makeRow(11, "Trip", { status: "todo" })];
  const snapshot: DatabaseSnapshot = { node: makeRow(1, "Trips").node, fields: FIELDS, views: [view(1, "table", { hidden: ["edited"] })], rows: paperRows };
  const cells = (table: ReturnType<typeof databaseTable>) => table.content!.map((row) => row.content!.map((item) => item.content?.[0].content?.[0]?.text ?? ""));

  test("leaves out columns nobody filled in and writes days in words", () => {
    expect(cells(databaseTable(snapshot, "2026-12-24", { forPaper: true }))).toEqual([
      ["Name", "Status", "Date", "Cost"],
      ["Rent", "Done", "5\u00a0Dec\u00a02026", "12.5"],
      ["Trip", "To do", "", ""],
    ]);
  });

  test("other exports keep every column and the plain date", () => {
    const [head, first] = cells(databaseTable(snapshot, "2026-12-24"));
    expect(head).toContain("Link");
    expect(first).toContain("2026-12-05");
  });
});
