import { describe, expect, test } from "bun:test";
import { menuShortcut } from "./menu-shortcut";

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({ key: k, code: "", metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as KeyboardEvent;

describe("menuShortcut", () => {
  test("maps the page shortcuts", () => {
    expect(menuShortcut(key("d"))).toBe("duplicate");
    expect(menuShortcut(key("R", { shiftKey: true }))).toBe("rename");
    expect(menuShortcut(key("P", { shiftKey: true }))).toBe("move");
    expect(menuShortcut(key("Enter", { shiftKey: true }))).toBe("open-tab");
  });

  test("command option L copies the link", () => {
    expect(menuShortcut(key("¬", { altKey: true, code: "KeyL" }))).toBe("copy-link");
  });

  test("ctrl works too", () => {
    expect(menuShortcut(key("d", { metaKey: false, ctrlKey: true }))).toBe("duplicate");
  });

  test("ignores other combinations", () => {
    expect(menuShortcut(key("d", { shiftKey: true }))).toBeNull();
    expect(menuShortcut(key("r"))).toBeNull();
    expect(menuShortcut(key("d", { metaKey: false }))).toBeNull();
    expect(menuShortcut(key("p", { shiftKey: true, altKey: true }))).toBeNull();
  });
});
