import { describe, expect, test } from "bun:test";
import type { MapEdge, MapNode } from "../../../lib/types";
import { createLayout, pinNode, reheatLayout, settleLayout, stepLayout, unpinNode } from "./force-layout";

function node(id: number, title = `Page ${id}`): MapNode {
  return { id, space_id: 1, parent_id: null, kind: "page", title, icon: "", attachment_id: null };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

describe("force-layout", () => {
  test("seeds deterministic, finite, non-overlapping coordinates", () => {
    const items = [node(1), node(2), node(3), node(4)];
    const first = createLayout(items, []);
    const second = createLayout(items, []);
    expect(first.nodes.map((item) => [item.x, item.y])).toEqual(second.nodes.map((item) => [item.x, item.y]));
    for (let i = 0; i < first.nodes.length; i++) {
      expect(Number.isFinite(first.nodes[i].x)).toBe(true);
      expect(Number.isFinite(first.nodes[i].y)).toBe(true);
      for (let j = i + 1; j < first.nodes.length; j++) {
        expect(distance(first.nodes[i], first.nodes[j])).toBeGreaterThan(10);
      }
    }
  });

  test("preserves previous node coordinates when updating graph", () => {
    const initial = createLayout([node(1), node(2)], []);
    initial.nodes[0].x = 123;
    initial.nodes[0].y = -45;
    const updated = createLayout([node(1), node(2), node(3)], [], initial.nodes);
    const kept = updated.nodes.find((item) => item.id === 1);
    expect(kept?.x).toBe(123);
    expect(kept?.y).toBe(-45);
  });

  test("keeps unlinked nodes near center and pulls linked pairs closer", () => {
    const items = [node(1), node(2), node(3), node(4), node(5)];
    const edges: MapEdge[] = [{ source: 1, target: 2, kind: "link" }];
    const layout = createLayout(items, edges);
    settleLayout(layout);
    expect(layout.active).toBe(false);
    const byId = new Map(layout.nodes.map((item) => [item.id, item]));
    const linkedDist = distance(byId.get(1)!, byId.get(2)!);
    for (const item of layout.nodes) {
      expect(Math.hypot(item.x, item.y)).toBeLessThan(600);
    }
    expect(linkedDist).toBeLessThan(260);
  });

  test("pins dragged node in place and reheats neighbors cleanly", () => {
    const layout = createLayout([node(1), node(2)], [{ source: 1, target: 2, kind: "link" }]);
    settleLayout(layout);
    pinNode(layout, 1, 300, 0);
    reheatLayout(layout);
    expect(layout.active).toBe(true);
    for (let i = 0; i < 40; i++) stepLayout(layout);
    const pinned = layout.nodes.find((item) => item.id === 1)!;
    const neighbor = layout.nodes.find((item) => item.id === 2)!;
    expect(pinned.x).toBe(300);
    expect(pinned.y).toBe(0);
    expect(neighbor.x).toBeGreaterThan(50);
    unpinNode(layout, 1);
    expect(pinned.fx).toBeNull();
  });
});
