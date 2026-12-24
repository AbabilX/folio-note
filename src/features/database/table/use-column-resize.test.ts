import { describe, expect, test } from "bun:test";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { Column } from "../model/field-ref";
import { useColumnResize } from "./use-column-resize";

const status = { ref: "status", label: "Status", kind: "status" } as Column;

function setup() {
  const saved: object[] = [];
  const listeners = new Map<string, (event: object) => void>();
  const handle = {
    setPointerCapture: () => undefined,
    addEventListener: (type: string, run: (event: object) => void) => listeners.set(type, run),
    removeEventListener: (type: string) => listeners.delete(type),
  };
  const grid = { style: { setProperty: () => undefined } } as unknown as HTMLElement;
  const resize = useColumnResize({ gridRef: { current: grid }, columns: [status], widths: {}, onWidths: (widths) => saved.push(widths) });
  const down = { button: 0, clientX: 100, pointerId: 1, currentTarget: handle, prevented: false, preventDefault: () => (down.prevented = true), stopPropagation: () => undefined };
  resize.start(down as unknown as ReactPointerEvent<HTMLElement>, status);
  return { saved, down, send: (type: string, clientX: number) => listeners.get(type)?.({ type, clientX }) };
}

describe("resizing a column", () => {
  test("saves the new width when the mouse is let go", () => {
    const { saved, send } = setup();
    send("pointermove", 180);
    send("pointerup", 180);
    expect(saved).toEqual([{ status: 220 }]);
  });

  test("never lets the browser start dragging the header beside it", () => {
    expect(setup().down.prevented).toBe(true);
  });
});
