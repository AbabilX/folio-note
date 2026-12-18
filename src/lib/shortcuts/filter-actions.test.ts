import { describe, expect, test } from "bun:test";
import { effectiveBindings } from "./bindings";
import { filterActions } from "./filter-actions";

const bindings = effectiveBindings({});

describe("filterActions", () => {
  test("an empty search keeps every action", () => {
    expect(filterActions("  ", bindings, true).length).toBeGreaterThan(8);
  });

  test("matches the label", () => {
    expect(filterActions("sidebar", bindings, true).map((action) => action.id)).toEqual(["toggle-sidebar"]);
  });

  test("matches the group name", () => {
    expect(filterActions("layout", bindings, true).every((action) => action.group === "Layout")).toBe(true);
  });

  test("matches the current combo as shown", () => {
    expect(filterActions("⌘K", bindings, true).map((action) => action.id)).toEqual(["quick-switcher"]);
    expect(filterActions("ctrl+k", bindings, false).map((action) => action.id)).toEqual(["quick-switcher"]);
  });

  test("finds nothing for nonsense", () => {
    expect(filterActions("zzzz", bindings, true)).toEqual([]);
  });
});
