import { describe, expect, test } from "bun:test";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import { duplicatesBlocks } from "./duplicate-key";

const press = (code: string, shiftKey = false) =>
  ({ key: code.slice(3).toLowerCase(), code, keyCode: 0, metaKey: IS_MAC, ctrlKey: !IS_MAC, altKey: false, shiftKey }) as KeyboardEvent;

const focusedIn = (selector: string) => ({ closest: (wanted: string) => (wanted.includes(selector) ? {} : null) }) as unknown as Element;

describe("who gets Mod+D", () => {
  test("picked blocks and their menu", () => {
    expect(duplicatesBlocks(press("KeyD"), focusedIn(".has-picked-blocks"))).toBe(true);
    expect(duplicatesBlocks(press("KeyD"), focusedIn(".block-menu"))).toBe(true);
  });

  test("otherwise the page", () => {
    expect(duplicatesBlocks(press("KeyD"), focusedIn(".sidebar"))).toBe(false);
    expect(duplicatesBlocks(press("KeyD"), null)).toBe(false);
  });

  test("a page shortcut moved to another key still belongs to the page", () => {
    expect(duplicatesBlocks(press("KeyU", true), focusedIn(".has-picked-blocks"))).toBe(false);
  });
});
