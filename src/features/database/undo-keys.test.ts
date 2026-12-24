import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { KeyboardEvent } from "react";
import { IS_MAC } from "../../lib/shortcuts/platform";
import { useDatabaseStore } from "./store";
import { handleUndoKeys } from "./undo-keys";

const { undo, redo } = useDatabaseStore.getState();
let calls: string[];

beforeEach(() => {
  calls = [];
  useDatabaseStore.setState({ undo: (id) => void calls.push(`undo ${id}`), redo: (id) => void calls.push(`redo ${id}`) });
});

afterEach(() => useDatabaseStore.setState({ undo, redo }));

function press(key: string, { shiftKey = false, mod = true, tag = "div", inside = true } = {}) {
  let handled = false;
  const nativeEvent = { key, shiftKey, altKey: false, metaKey: mod && IS_MAC, ctrlKey: mod && !IS_MAC, isComposing: false, keyCode: 0 };
  const target = { matches: (tags: string) => tags.split(", ").includes(tag) };
  const event = { nativeEvent, target, currentTarget: { contains: () => inside }, preventDefault: () => (handled = true), stopPropagation: () => undefined };
  handleUndoKeys(event as unknown as KeyboardEvent<HTMLElement>, 7);
  return handled;
}

describe("undo in every view", () => {
  test("the keys undo and redo cell changes of this database", () => {
    expect(press("z") && press("z", { shiftKey: true })).toBe(true);
    expect(calls).toEqual(["undo 7", "redo 7"]);
  });

  test("a field being typed in, a popup and other keys keep their own", () => {
    expect(press("z", { tag: "input" }) || press("z", { tag: "textarea" })).toBe(false);
    expect(press("z", { inside: false }) || press("z", { mod: false }) || press("a")).toBe(false);
    expect(calls).toEqual([]);
  });
});
