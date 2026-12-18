import { describe, expect, test } from "bun:test";
import { DEFAULT_SETTINGS } from "./settings-defaults";
import { editorVariables, interfaceZoom, swipeThresholdScale } from "./editor-style";

describe("editorVariables", () => {
  test("defaults keep the current look", () => {
    const vars = editorVariables(DEFAULT_SETTINGS);
    expect(vars["--editor-size"]).toBe("16px");
    expect(vars["--editor-line"]).toBe("1.7");
    expect(vars["--page-width"]).toBe("760px");
  });

  test("wide and full pages", () => {
    expect(editorVariables({ ...DEFAULT_SETTINGS, pageWidth: "wide" })["--page-width"]).toBe("1000px");
    expect(editorVariables({ ...DEFAULT_SETTINGS, pageWidth: "full" })["--page-width"]).toBe("none");
  });

  test("every font keeps Bangla", () => {
    for (const editorFont of ["sans", "serif", "mono"] as const) {
      expect(editorVariables({ ...DEFAULT_SETTINGS, editorFont })["--editor-font"]).toContain("Noto Sans Bengali");
    }
  });
});

describe("interfaceZoom", () => {
  test("small, default, large", () => {
    expect(interfaceZoom("small")).toBeLessThan(1);
    expect(interfaceZoom("default")).toBe(1);
    expect(interfaceZoom("large")).toBeGreaterThan(1);
  });
});

describe("swipeThresholdScale", () => {
  test("high sensitivity needs a shorter swipe", () => {
    expect(swipeThresholdScale("high")).toBeLessThan(swipeThresholdScale("normal"));
    expect(swipeThresholdScale("low")).toBeGreaterThan(swipeThresholdScale("normal"));
    expect(swipeThresholdScale("normal")).toBe(1);
  });
});
