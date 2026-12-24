import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { pasteOnOneLine } from "./paste-on-one-line";
import { TitleField } from "./title-field";

const css = readFileSync(new URL("./title-field.css", import.meta.url), "utf8");
const LONG_TITLE = "কর্মপরিকল্পনা ও দ্রুত সিদ্ধান্তের গুরুত্বপূর্ণ তালিকা for the whole product team";

function ruleBody(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("}", start));
}

function render(title: string) {
  return renderToStaticMarkup(createElement(TitleField, { title, locked: false, onChange: () => {}, onEnter: () => {} }));
}

describe("the page title field", () => {
  test("is a field that can wrap, not a one-line input", () => {
    const html = render(LONG_TITLE);
    expect(html).toContain("<textarea");
    expect(html).not.toContain("<input");
  });

  test("carries the title a second time, so the field grows with it", () => {
    expect(render(LONG_TITLE)).toContain(`data-title="${LONG_TITLE}"`);
    expect(ruleBody(".page-title-field::after")).toContain("attr(data-title)");
  });

  test("the copy and the field wrap alike and have room for deep Bangla letters", () => {
    const shared = ruleBody(".page-title-field::after,\n.page-title-input");
    for (const part of ["grid-area: 1 / 1", "white-space: pre-wrap", "overflow-wrap: anywhere", "padding: 0.2em 0"]) {
      expect(shared).toContain(part);
    }
  });

  test("a title with markup in it stays text", () => {
    expect(render('"><img src=x onerror=alert(1)>')).not.toContain("<img");
  });
});

describe("pasting into the title", () => {
  function paste(text: string) {
    const inserted: string[] = [];
    let stopped = false;
    const event = { clipboardData: { getData: () => text }, preventDefault: () => (stopped = true) };
    pasteOnOneLine(event, (line) => inserted.push(line));
    return { inserted, stopped };
  }

  test("text with line breaks goes in as one line, typed by the browser so undo still works", () => {
    expect(paste("first\nsecond")).toEqual({ inserted: ["first second"], stopped: true });
  });

  test("text on one line is left to the browser", () => {
    expect(paste("one line")).toEqual({ inserted: [], stopped: false });
    expect(paste("")).toEqual({ inserted: [], stopped: false });
  });
});
