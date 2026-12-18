import { expect, test } from "bun:test";
import { markdownWithTitle } from "./markdown-with-title";

test("puts the title as the first heading", () => {
  expect(markdownWithTitle("Body text\n", "  Plan ")).toBe("# Plan\n\nBody text\n");
});

test("leaves the body alone without a title", () => {
  expect(markdownWithTitle("[Other](folio://page/4)", " ")).toBe("[Other](folio://page/4)");
});
