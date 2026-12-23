import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChangesActions } from "./changes-actions";

const noop = () => undefined;
const draw = (busy: boolean, onReview?: () => void) =>
  renderToStaticMarkup(createElement(ChangesActions, { busy, onRevertAll: noop, onKeepAll: noop, onReview }));

test("the three actions are icons that still say what they do", () => {
  const html = draw(false, noop);
  for (const name of ["Revert all", "Keep all", "Review"]) {
    expect(html).toContain(`aria-label="${name}"`);
    expect(html).toContain(`title="${name}"`);
  }
  // Words inside the buttons wrapped onto two lines in a narrow panel.
  expect(html.replace(/<[^>]+>/g, "").trim()).toBe("");
});

test("Review is left out when there is nothing to open", () => {
  expect(draw(false)).not.toContain("Review");
});

test("while reverting, the liquid fill shows and every button is off", () => {
  const html = draw(true, noop);
  expect(html).toContain("Reverting");
  expect(html.match(/<button/g)?.length).toBe(html.match(/disabled=""/g)?.length);
});
