import { describe, expect, test } from "bun:test";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import { runHooks } from "../../../lib/testing/hook-runner";
import { closesOutline, useCloseOnEscape } from "./outline-escape";

function escapeOutlineFrom(place: string) {
  const restore = installAppWindow({});
  Object.assign(window, { closest: (selector: string) => (selector === place ? {} : null) });
  let closed = 0;
  runHooks(() => useCloseOnEscape(true, () => void closed++))();
  const event = Object.assign(new Event("keydown", { cancelable: true }), { key: "Escape", isComposing: false });
  window.dispatchEvent(event);
  restore();
  return { closed, usedUp: event.defaultPrevented };
}

describe("closing the outline from the keyboard", () => {
  test("Escape closes it", () => {
    expect(closesOutline({ key: "Escape", isComposing: false })).toBe(true);
  });

  test("Escape closes it even when the editor or a code block already used the key", () => {
    expect(closesOutline({ key: "Escape", isComposing: false, defaultPrevented: true } as never)).toBe(true);
  });

  test("Escape that ends typing with an input method does not", () => {
    expect(closesOutline({ key: "Escape", isComposing: true })).toBe(false);
  });

  test("other keys do not", () => {
    expect(closesOutline({ key: "Enter", isComposing: false })).toBe(false);
  });

  test("Escape in the text is used up, so the editor does not pick a block with the same key", () => {
    expect(escapeOutlineFrom(".ProseMirror")).toEqual({ closed: 1, usedUp: true });
  });

  test("Escape in an open popup still reaches the popup", () => {
    expect(escapeOutlineFrom(".popup")).toEqual({ closed: 1, usedUp: false });
  });
});
