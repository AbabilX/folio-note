import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LiquidFill } from "./liquid-fill";

function markup(props: Parameters<typeof LiquidFill>[0]) {
  return renderToStaticMarkup(createElement(LiquidFill, props));
}

describe("LiquidFill", () => {
  test("known progress shows the percent and sets the level", () => {
    const html = markup({ value: 0.25, label: "Importing" });
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="25"');
    expect(html).toContain("--lf-level:0.25");
    expect(html).not.toContain("lf-tide");
    expect(html).not.toContain("aria-busy");
  });

  test("unknown progress is busy, rises and falls, and shows no percent", () => {
    const html = markup({ label: "Saving" });
    expect(html).toContain("lf-tide");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Saving"');
    expect(html).not.toContain("aria-valuenow");
    expect(html).toContain("--lf-level:0.5");
  });

  test("an empty known bar hides its wave", () => {
    expect(markup({ value: 0 })).toContain("data-empty");
    expect(markup({ value: 0.1 })).not.toContain("data-empty");
  });

  test("size picks the size class", () => {
    expect(markup({ size: "xs" })).toContain("lf-xs");
    expect(markup({})).toContain("lf-md");
  });
});
