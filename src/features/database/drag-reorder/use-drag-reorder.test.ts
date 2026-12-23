import { describe, expect, test } from "bun:test";
import type { DragEvent } from "react";
import { runHooks } from "../../../lib/testing/hook-runner";
import { useDragReorder } from "./use-drag-reorder";

function dragEvent(clientX: number, left = 0) {
  return {
    clientX,
    dataTransfer: { setData: () => undefined },
    currentTarget: { getBoundingClientRect: () => ({ left, width: 100, top: 0, height: 20 }) },
    preventDefault: () => undefined,
    stopPropagation: () => undefined,
  } as unknown as DragEvent;
}

function setup() {
  const moves: number[][] = [];
  const render = runHooks(() => useDragReorder({ axis: "x", onMove: (from, to) => moves.push([from, to]) }));
  return { moves, render };
}

describe("useDragReorder", () => {
  test("drops an item after the one under the pointer and shows a line there", () => {
    const { moves, render } = setup();
    render().handleProps(0).onDragStart(dragEvent(10));
    render().targetProps(2, 3).onDragOver(dragEvent(280, 200));
    expect(render().targetProps(2, 3)["data-drop"]).toBe("after");
    render().targetProps(2, 3).onDrop(dragEvent(280, 200));
    expect(moves).toEqual([[0, 2]]);
    expect(render().targetProps(2, 3)["data-drop"]).toBeUndefined();
  });

  test("dropping at the same place changes nothing", () => {
    const { moves, render } = setup();
    render().handleProps(1).onDragStart(dragEvent(10));
    render().targetProps(1, 3).onDragOver(dragEvent(190, 100));
    expect(render().targetProps(2, 3)["data-drop"]).toBeUndefined();
    render().targetProps(1, 3).onDrop(dragEvent(190, 100));
    expect(moves).toEqual([]);
  });

  test("a foreign drag is ignored", () => {
    const { moves, render } = setup();
    render().targetProps(1, 3).onDragOver(dragEvent(190, 100));
    render().targetProps(1, 3).onDrop(dragEvent(190, 100));
    expect(moves).toEqual([]);
  });
});
