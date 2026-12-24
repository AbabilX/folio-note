import { expect, test } from "bun:test";
import { findElement } from "../../../lib/testing/element-tree";
import { MarkdownTable } from "./markdown-table";

const drawn = MarkdownTable({ rows: [["তারিখ", "Platform"], ["২৮ ডিসেম্বর", "YouTube"]] });

test("the first row is the header", () => {
  const head = findElement(drawn, (element) => element.type === "thead");
  expect(findElement(head, (element) => element.type === "th")?.key).toBe("0");
  expect(findElement(findElement(drawn, (element) => element.type === "tbody"), (element) => element.type === "th")).toBeNull();
});

test("the table can be scrolled with the keyboard", () => {
  expect(drawn.props).toMatchObject({ role: "region", tabIndex: 0, "aria-label": "Table" });
});
