import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { KeyboardEvent, ReactElement } from "react";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import { runHooks } from "../../../lib/testing/hook-runner";
import { PopupPanel } from ".";

type Portal = { children: ReactElement<{ onKeyDown: (event: KeyboardEvent<HTMLElement>) => void }> };

const savedDocument = globalThis.document;
const listeners = new Map<string, (event: unknown) => void>();
let restoreWindow = () => undefined as unknown;

beforeEach(() => {
  restoreWindow = installAppWindow({});
  const body = { nodeType: 1 };
  const addEventListener = (name: string, listener: (event: unknown) => void) => listeners.set(name, listener);
  globalThis.document = { body, activeElement: body, addEventListener, removeEventListener: () => undefined } as unknown as Document;
});

afterEach(() => {
  globalThis.document = savedDocument;
  restoreWindow();
});

function open(onTab?: (backwards: boolean) => void) {
  const log: string[] = [];
  const owner = { contains: (node: unknown) => node === "owner" } as unknown as Element;
  const render = runHooks(() => PopupPanel({ label: "Test", anchor: { x: 0, y: 0 }, owner, onClose: () => log.push("close"), onTab, children: null }));
  const press = (key: string, more = {}) => {
    const field = { tagName: "INPUT", focus: () => log.push("focus") };
    const event = {
      key,
      shiftKey: false,
      defaultPrevented: false,
      nativeEvent: { isComposing: false },
      target: field,
      currentTarget: { querySelectorAll: () => [field] },
      preventDefault: () => log.push("handled"),
      stopPropagation: () => undefined,
      ...more,
    };
    (render() as unknown as Portal).children.props.onKeyDown(event as unknown as KeyboardEvent<HTMLElement>);
  };
  render();
  return { log, press };
}

describe("a database popup", () => {
  test("Escape closes it, but not while an input method is writing", () => {
    const { log, press } = open();
    press("Escape", { nativeEvent: { isComposing: true } });
    expect(log).toEqual([]);
    press("Escape");
    expect(log).toEqual(["close"]);
  });

  test("Tab stays inside a menu and leaves a cell editor", () => {
    const menu = open();
    menu.press("Tab");
    expect(menu.log).toEqual(["handled", "focus"]);
    const steps: boolean[] = [];
    const editor = open((backwards) => steps.push(backwards));
    editor.press("Tab", { shiftKey: true });
    expect(steps).toEqual([true]);
  });

  test("a press outside closes it, a press on its own button is left to the button", () => {
    const { log } = open();
    listeners.get("mousedown")!({ target: "owner" });
    expect(log).toEqual([]);
    listeners.get("mousedown")!({ target: "elsewhere" });
    expect(log).toEqual(["close"]);
  });
});
