import { describe, expect, test } from "bun:test";
import { headerTarget, ownsHeader } from "./header-target";


describe("headerTarget", () => {
  test("no split means every pane keeps its own header", () => {
    expect(headerTarget({ split: false, focused: "side", sideActiveKey: "page:7" })).toBeNull();
  });

  test("focused main pane owns the header", () => {
    expect(headerTarget({ split: true, focused: "main", sideActiveKey: "page:7" })).toEqual({ pane: "main", key: null });
  });

  test("focused side pane gives the header to its active tab", () => {
    expect(headerTarget({ split: true, focused: "side", sideActiveKey: "page:7" })).toEqual({ pane: "side", key: "page:7" });
  });

  test("an empty side pane hands the header back to main", () => {
    expect(headerTarget({ split: true, focused: "side", sideActiveKey: null })).toEqual({ pane: "main", key: null });
  });
});

describe("ownsHeader", () => {
  const sideTarget = { pane: "side" as const, key: "page:7" };

  test("the main pane owns a main target whatever its page", () => {
    expect(ownsHeader({ pane: "main", key: null }, "main", null)).toBe(true);
  });

  test("only the matching side tab owns a side target", () => {
    expect(ownsHeader(sideTarget, "side", "page:7")).toBe(true);
    expect(ownsHeader(sideTarget, "side", "page:8")).toBe(false);
    expect(ownsHeader(sideTarget, "main", null)).toBe(false);
  });

  test("nobody owns a missing target", () => {
    expect(ownsHeader(null, "main", null)).toBe(false);
  });
});
