import { afterEach, describe, expect, test } from "bun:test";
import type { HoverIntent } from "./hover-intent";
import { watchPageHover } from "./watch-page-hover";

const before = (globalThis as { window?: unknown }).window;
afterEach(() => Object.assign(globalThis, { window: before }));

const link = { contains: (node: unknown) => node === link || node === "child" };
const inside = { closest: () => link };
const outside = { closest: () => null };

function setup() {
  Object.assign(globalThis, { window: new EventTarget() });
  const root = new EventTarget();
  const calls: string[] = [];
  const intent: HoverIntent<Element> = { enter: () => calls.push("enter"), leave: () => calls.push("leave"), dismiss: () => calls.push("dismiss") };
  const stop = watchPageHover(root as unknown as HTMLElement, intent);
  const fire = (on: EventTarget, type: string, fields: object) => {
    const event = new Event(type);
    for (const [key, value] of Object.entries(fields)) Object.defineProperty(event, key, { value });
    on.dispatchEvent(event);
  };
  return { root, calls, stop, fire };
}

const mouse = (target: unknown) => ({ target, pointerType: "mouse", buttons: 0 });

describe("watchPageHover", () => {
  test("a mouse over a page link enters, touch and drags do not", () => {
    const { root, calls, fire } = setup();
    fire(root, "pointerover", { ...mouse(inside), pointerType: "touch" });
    fire(root, "pointerover", { ...mouse(inside), buttons: 1 });
    fire(root, "pointerover", mouse(outside));
    expect(calls).toEqual([]);
    fire(root, "pointerover", mouse(inside));
    expect(calls).toEqual(["enter"]);
  });

  test("only leaving the whole link counts", () => {
    const { root, calls, fire } = setup();
    fire(root, "pointerover", mouse(inside));
    fire(root, "pointerout", { relatedTarget: "child" });
    fire(root, "pointerout", { relatedTarget: null });
    expect(calls).toEqual(["enter", "leave"]);
  });

  test("scroll, typing and a press dismiss until stopped", () => {
    const { calls, stop, fire } = setup();
    for (const type of ["scroll", "keydown", "pointerdown"]) fire(window, type, {});
    expect(calls).toEqual(["dismiss", "dismiss", "dismiss"]);
    stop();
    fire(window, "keydown", {});
    expect(calls).toEqual(["dismiss", "dismiss", "dismiss", "leave"]);
  });
});
