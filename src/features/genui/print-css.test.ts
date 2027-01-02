import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GenUI } from "./index";
import { templates } from "./templates";

const css = await Bun.file(new URL("./genui.css", import.meta.url)).text();
const print = css.slice(css.indexOf("@media print"));

test("a widget can break between pages, but never through a line of text", () => {
  // A size container is one solid box for the printer, which slices it anywhere.
  expect(print).toContain("container-type: normal");
  expect(print).toMatch(/\.genui-row[^{]*\{[^}]*break-inside: avoid/);
});

test("line breaks in details are printed", () => {
  const details = templates.find((template) => template.type === "details")!;
  expect(renderToStaticMarkup(createElement(GenUI, { widget: details, print: true }))).toContain("gu-answer");
  expect(css).toMatch(/\.gu-answer[^{]*\{[^}]*pre-wrap/);
});

test("the area chart prints with a light fill instead of a gradient", () => {
  const area = templates.find((template) => template.type === "area")!;
  const html = renderToStaticMarkup(createElement(GenUI, { widget: area, print: true }));
  expect(html).toContain('fill-opacity="0.18"');
  expect(html).not.toContain("url(#");
});
