import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { RowFields } from "../../../../lib/types";
import { FIELDS, makeRow } from "../../../database/model/test-fixtures";
import { FieldLines } from "./index";

const data: RowFields = {
  database: makeRow(1, "Trips").node,
  fields: [...FIELDS].reverse(),
  values: { 1: "<b>নোট</b>\nline", 2: "12.5", 3: "1", 4: "[1,2]", 6: "1", 7: "https://a.com/x" },
};

function draw(locked = false) {
  return renderToStaticMarkup(createElement(FieldLines, { data, locked, onValue: () => undefined, onOptions: () => undefined }));
}

const count = (html: string, text: string) => html.split(text).length - 1;

describe("the fields on a row page", () => {
  test("one line per field in the order of the database", () => {
    const html = draw();
    expect(count(html, 'class="row-field"')).toBe(FIELDS.length);
    const places = FIELDS.map((field) => html.indexOf(`title="${field.name}"`));
    expect(places).toEqual([...places].sort((left, right) => left - right));
    for (const text of ["12.5", "High", "Red", "Green", "a.com/x", "Empty"]) expect(html).toContain(text);
  });

  test("user text stays text", () => {
    const html = draw();
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;নোট&lt;/b&gt;");
  });

  test("every value is reachable by keyboard and says its name", () => {
    const html = draw();
    expect(count(html, 'tabindex="0"')).toBe(FIELDS.length);
    expect(html).toContain('aria-label="Cost: 12.5"');
    expect(html).toContain('aria-label="Due: Empty"');
  });

  test("a locked row is read only", () => {
    const html = draw(true);
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('tabindex="0"');
    expect(html).toContain("12.5");
  });
});
