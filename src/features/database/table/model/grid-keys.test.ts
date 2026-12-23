import { describe, expect, test } from "bun:test";
import { gridCommand, type GridKey } from "./grid-keys";

const press = (key: string, more: Partial<GridKey> = {}, mac = true) =>
  gridCommand({ key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, isComposing: false, keyCode: 0, ...more }, mac);

describe("gridCommand", () => {
  test("arrows move, Shift extends and Mod jumps to the edge", () => {
    expect(press("ArrowDown")).toEqual({ type: "move", rows: 1, columns: 0, extend: false });
    expect(press("ArrowLeft", { shiftKey: true })).toEqual({ type: "move", rows: 0, columns: -1, extend: true });
    expect(press("ArrowRight", { metaKey: true })).toEqual({ type: "move", rows: 0, columns: Infinity, extend: false });
    expect(press("End")).toEqual({ type: "move", rows: 0, columns: Infinity, extend: false });
    expect(press("PageDown")).toEqual({ type: "move", rows: 10, columns: 0, extend: false });
  });

  test("Tab reads forward and Shift+Tab backward", () => {
    expect(press("Tab")).toEqual({ type: "tab", direction: 1 });
    expect(press("Tab", { shiftKey: true })).toEqual({ type: "tab", direction: -1 });
  });

  test("Enter and F2 edit, typing starts a new value", () => {
    expect(press("Enter")).toEqual({ type: "edit", draft: null });
    expect(press("F2")).toEqual({ type: "edit", draft: null });
    expect(press("a")).toEqual({ type: "edit", draft: "a" });
    expect(press("ক্ষ")).toEqual({ type: "edit", draft: "ক্ষ" });
    expect(press(" ")).toEqual({ type: "space" });
  });

  test("an input method starts a blank editor and keeps the key", () => {
    expect(press("a", { keyCode: 229 })).toEqual({ type: "compose" });
    expect(press("Process")).toEqual({ type: "compose" });
    expect(press("Dead")).toEqual({ type: "compose" });
  });

  test("Backspace and Delete clear, Escape leaves", () => {
    expect(press("Backspace")).toEqual({ type: "clear" });
    expect(press("Delete")).toEqual({ type: "clear" });
    expect(press("Escape")).toEqual({ type: "escape" });
  });

  test("Mod shortcuts follow the platform", () => {
    expect(press("z", { metaKey: true })).toEqual({ type: "undo" });
    expect(press("Z", { metaKey: true, shiftKey: true })).toEqual({ type: "redo" });
    expect(press("z", { ctrlKey: true }, false)).toEqual({ type: "undo" });
    expect(press("y", { ctrlKey: true }, false)).toEqual({ type: "redo" });
    expect(press("a", { metaKey: true })).toEqual({ type: "select-all" });
    expect(press("Enter", { metaKey: true })).toEqual({ type: "open" });
  });

  test("other shortcuts and lone modifier keys are left alone", () => {
    expect(press("k", { metaKey: true })).toBeNull();
    expect(press("c", { metaKey: true })).toBeNull();
    expect(press("Shift")).toBeNull();
    expect(press("F5")).toBeNull();
    expect(press("p", { ctrlKey: true })).toBeNull();
  });

  test("AltGr letters on Windows are typing", () => {
    expect(press("@", { ctrlKey: true, altKey: true }, false)).toEqual({ type: "edit", draft: "@" });
  });
});
