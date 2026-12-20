import { describe, expect, test } from "bun:test";
import { captureKeyAction, isCaptureWindowRequested } from "./capture-keys";

const key = (name: string, extra: Partial<Parameters<typeof captureKeyAction>[0]> = {}) => ({
  key: name,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  isComposing: false,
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

describe("isCaptureWindowRequested", () => {
  test("only the capture address asks for the capture window", () => {
    expect(isCaptureWindowRequested("?capture=1")).toBe(true);
    expect(isCaptureWindowRequested("")).toBe(false);
    expect(isCaptureWindowRequested("?capture=0")).toBe(false);
    expect(isCaptureWindowRequested("?page=1&space=1")).toBe(false);
  });
});
