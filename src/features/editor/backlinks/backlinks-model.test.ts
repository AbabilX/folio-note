import { describe, expect, test } from "bun:test";
import { COLLAPSE_ABOVE, linkedFromLabel, startsCollapsed } from "./backlinks-model";

describe("startsCollapsed", () => {
  test("a short list starts open", () => {
    expect(startsCollapsed(1)).toBe(false);
    expect(startsCollapsed(COLLAPSE_ABOVE)).toBe(false);
  });

  test("more than five links starts closed", () => {
    expect(startsCollapsed(6)).toBe(true);
  });
});

describe("linkedFromLabel", () => {
  test("shows the count", () => expect(linkedFromLabel(3, false)).toBe("Linked from (3)"));
  test("shows a plus when the list was cut short", () => expect(linkedFromLabel(200, true)).toBe("Linked from (200+)"));
});
