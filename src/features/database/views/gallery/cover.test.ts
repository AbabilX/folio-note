import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { makeRow } from "../../model/test-fixtures";
import { Cover } from "./cover";

function draw(layout: string, image: string | null = null) {
  const row = makeRow(1, "Trip", { preview: "Some words" });
  return renderToStaticMarkup(createElement(Cover, { row: { ...row, image, node: { ...row.node, layout } } }));
}

describe("gallery card cover", () => {
  test("shows the page's gradient cover", () => {
    expect(draw('{"cover":{"kind":"gradient","name":"sea"}}', "first")).toContain('data-gradient="sea"');
  });

  test("shows the page's picture cover instead of the text", () => {
    const html = draw('{"cover":{"kind":"image","id":"abc","y":10}}');
    expect(html).toContain("Loading picture");
    expect(html).not.toContain("Some words");
  });

  test("without a cover it uses the first picture, then the text", () => {
    expect(draw("", "first")).toContain("Loading picture");
    expect(draw("{broken")).toContain("Some words");
  });
});
