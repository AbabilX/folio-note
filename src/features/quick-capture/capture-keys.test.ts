import { describe, expect, test } from "bun:test";
import { captureKeyAction, inputAction, isCaptureWindowRequested } from "./capture-keys";

const key = (name: string, extra: Partial<Parameters<typeof captureKeyAction>[0]> = {}) => ({
  key: name,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  isComposing: false,
  code: "",
  keyCode: 0,
  ...extra,
});

describe("captureKeyAction", () => {
  test("Escape closes the window", () => {
    expect(captureKeyAction(key("Escape"))).toBe("close");
  });

  test("Enter saves", () => {
    expect(captureKeyAction(key("Enter"))).toBe("save");
  });

  test("Cmd+Enter and Ctrl+Enter save", () => {
    expect(captureKeyAction(key("Enter", { metaKey: true }))).toBe("save");
    expect(captureKeyAction(key("Enter", { ctrlKey: true }))).toBe("save");
  });

  test("Shift+Enter makes a new line", () => {
    expect(captureKeyAction(key("Enter", { shiftKey: true }))).toBe("none");
  });

  test("Enter while an input method is composing never saves", () => {
    expect(captureKeyAction(key("Enter", { isComposing: true }))).toBe("none");
  });

  test("other keys do nothing", () => {
    expect(captureKeyAction(key("a"))).toBe("none");
  });
});

describe("captureKeyAction on odd keyboards", () => {
  test("the keypad Enter saves", () => {
    expect(captureKeyAction(key("Unidentified", { code: "NumpadEnter" }))).toBe("save");
    expect(captureKeyAction(key("Enter", { code: "NumpadEnter" }))).toBe("save");
  });

  test("an Enter that only has the old key code still saves", () => {
    expect(captureKeyAction(key("Unidentified", { keyCode: 13 }))).toBe("save");
  });

  test("a stuck composing flag does not block a real Enter key", () => {
    expect(captureKeyAction(key("Enter", { isComposing: true, keyCode: 13 }))).toBe("save");
  });

  test("the 229 key code of an input method never saves", () => {
    expect(captureKeyAction(key("Enter", { keyCode: 229 }))).toBe("none");
    expect(captureKeyAction(key("Enter", { isComposing: true, keyCode: 229 }))).toBe("none");
  });

  test("Cmd+Enter on the keypad saves", () => {
    expect(captureKeyAction(key("Enter", { code: "NumpadEnter", metaKey: true }))).toBe("save");
  });
});

describe("inputAction", () => {
  test("a line break that the browser is about to type saves instead", () => {
    expect(inputAction({ inputType: "insertLineBreak", isComposing: false }, false)).toBe("save");
    expect(inputAction({ inputType: "insertParagraph", isComposing: false }, false)).toBe("save");
  });

  test("Shift keeps the new line", () => {
    expect(inputAction({ inputType: "insertLineBreak", isComposing: false }, true)).toBe("none");
  });

  test("typing and composing are left alone", () => {
    expect(inputAction({ inputType: "insertText", isComposing: false }, false)).toBe("none");
    expect(inputAction({ inputType: "insertLineBreak", isComposing: true }, false)).toBe("none");
  });
});

describe("isCaptureWindowRequested", () => {
  test("only the capture address asks for the capture window", () => {
    expect(isCaptureWindowRequested("?capture=1")).toBe(true);
    expect(isCaptureWindowRequested("")).toBe(false);
    expect(isCaptureWindowRequested("?capture=0")).toBe(false);
    expect(isCaptureWindowRequested("?page=1&space=1")).toBe(false);
  });
});
