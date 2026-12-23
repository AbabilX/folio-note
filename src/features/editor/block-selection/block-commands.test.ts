import { describe, expect, test } from "bun:test";
import { blockCommandFor, type BlockCommand } from "./block-commands";

type Keys = Partial<Pick<KeyboardEvent, "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "keyCode" | "code">>;

const press = (key: string, more: Keys = {}) =>
  ({ key, code: more.code ?? (/^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key), keyCode: 0, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...more }) as KeyboardEvent;

const onMac = (key: string, more?: Keys) => blockCommandFor(press(key, more), true);
const onWindows = (key: string, more?: Keys) => blockCommandFor(press(key, more), false);

describe("what a key does while blocks are picked", () => {
  const plain: [string, Keys, BlockCommand | null][] = [
    ["Escape", {}, "outer"],
    ["ArrowUp", {}, "up"],
    ["ArrowDown", {}, "down"],
    ["ArrowUp", { shiftKey: true }, "extend-up"],
    ["ArrowDown", { shiftKey: true }, "extend-down"],
    ["ArrowLeft", {}, "text-start"],
    ["ArrowRight", {}, "text-end"],
    ["Enter", {}, "text-end"],
    ["Enter", { shiftKey: true }, "text-end"],
    ["Tab", {}, "indent"],
    ["Tab", { shiftKey: true }, "outdent"],
    ["Backspace", {}, "delete"],
    ["Delete", { altKey: true }, "delete"],
    ["Shift", { shiftKey: true }, null],
    ["Meta", { metaKey: true }, null],
    ["PageDown", {}, null],
  ];
  for (const [key, more, command] of plain) {
    test(`${Object.keys(more).join("+")} ${key}`, () => expect(onMac(key, more)).toBe(command));
  }

  test("the command key on a Mac and Ctrl elsewhere", () => {
    expect(onMac("a", { metaKey: true })).toBe("all");
    expect(onWindows("a", { ctrlKey: true })).toBe("all");
    expect(onMac("d", { metaKey: true })).toBe("duplicate");
    expect(onMac("ArrowUp", { metaKey: true, shiftKey: true })).toBe("move-up");
    expect(onWindows("ArrowDown", { ctrlKey: true, shiftKey: true })).toBe("move-down");
    expect(onMac("/", { metaKey: true, code: "Slash" })).toBe("menu");
  });

  test("shortcuts work on a Bangla keyboard", () => {
    expect(onMac("ড", { metaKey: true, code: "KeyD" })).toBe("duplicate");
  });

  test("letters, Bangla letters and input methods go back to the text", () => {
    expect(onMac("k")).toBe("type");
    expect(onMac("K", { shiftKey: true })).toBe("type");
    expect(onMac("ক", { code: "KeyK" })).toBe("type");
    expect(onMac("å", { altKey: true, code: "KeyA" })).toBe("type");
    expect(onMac("Process", { keyCode: 229 })).toBe("type");
    expect(onMac("Dead")).toBe("type");
    expect(onWindows("@", { ctrlKey: true, altKey: true, code: "KeyQ" })).toBe("type");
  });

  test("copy, paste, undo and app shortcuts are left alone", () => {
    for (const key of ["c", "x", "v", "z", "q", "w"]) expect(onMac(key, { metaKey: true })).toBeNull();
    expect(onWindows("c", { ctrlKey: true })).toBeNull();
  });

  test("formatting works on the text of the picked blocks", () => {
    expect(onMac("b", { metaKey: true })).toBe("format");
    expect(onMac("8", { metaKey: true, shiftKey: true, code: "Digit8" })).toBe("format");
    expect(onMac("1", { metaKey: true, altKey: true, code: "Digit1" })).toBe("format");
  });

  test("Mac line editing keys do not touch the hidden cursor", () => {
    expect(onMac("k", { ctrlKey: true })).toBe("nothing");
    expect(onMac("d", { ctrlKey: true })).toBe("nothing");
  });
});
