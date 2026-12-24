import { describe, expect, test } from "bun:test";
import { DEFAULT_LAYOUT, layoutVariables, parseLayout, serializeLayout } from "./page-layout";

describe("page layout", () => {
  test("an empty or broken layout is the default", () => {
    expect(parseLayout("")).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout("{oops")).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('{"font":"comic"}')).toEqual(DEFAULT_LAYOUT);
  });

  test("reads and writes the saved choices", () => {
    const layout = { font: "serif", small: true, full: false } as const;
    expect(parseLayout(serializeLayout(layout))).toEqual(layout);
  });

  test("only changed choices override the global settings", () => {
    expect(layoutVariables(DEFAULT_LAYOUT)).toEqual({});
    const variables = layoutVariables({ font: "mono", small: true, full: true });
    expect(variables["--page-width"]).toBe("none");
    expect(variables["--editor-size"]).toBe("14px");
    expect(variables["--editor-font"]).toContain("monospace");
  });

  test("keeps a cover and drops a damaged one", () => {
    const layout = { ...DEFAULT_LAYOUT, cover: { kind: "image", id: "a".repeat(64), y: 100 } } as const;
    expect(parseLayout(serializeLayout(layout))).toEqual(layout);
    expect(serializeLayout({ ...layout, font: "default" }).length).toBeLessThanOrEqual(500);
    expect(parseLayout('{"font":"serif","cover":{"kind":"gradient","name":"neon"}}')).toEqual({ ...DEFAULT_LAYOUT, font: "serif" });
  });
});
