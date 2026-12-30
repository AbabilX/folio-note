import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** In text that can be edited a browser shows the text cursor over a link too, though one click opens it here. */
test("a link in a page shows the hand", () => {
  const css = readFileSync("src/features/editor/editor-content.css", "utf8");
  const rule = css.match(/\.page-body \.ProseMirror a \{([^}]*)\}/)?.[1];
  expect(rule).toContain("cursor: pointer");
});
