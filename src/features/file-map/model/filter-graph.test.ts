import { describe, expect, test } from "bun:test";
import type { FileMap, MapNode } from "../../../lib/types";
import { buildVisibleGraph, connectedNeighborIds, nodeRadius } from "./filter-graph";

function makeNode(id: number, kind: MapNode["kind"], title: string, parentId: number | null = null): MapNode {
  return { id, space_id: 1, parent_id: parentId, kind, title, icon: "", attachment_id: kind === "file" ? `att-${id}` : null };
}

const SAMPLE_MAP: FileMap = {
  nodes: [
    makeNode(1, "folder", "Work"),
    makeNode(2, "page", "Report", 1),
    makeNode(3, "page", "Artifact"),
    makeNode(4, "file", "spec.pdf", 1),
  ],
  edges: [
    { source: 1, target: 2, kind: "folder" },
    { source: 1, target: 4, kind: "folder" },
    { source: 2, target: 3, kind: "link" },
  ],
};

describe("buildVisibleGraph", () => {
  test("hides folders and folder edges by default while keeping pages, files, and links", () => {
    const graph = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "" });
    expect(graph.nodes.map((node) => node.id)).toEqual([2, 3, 4]);
    expect(graph.edges).toEqual([{ source: 2, target: 3, kind: "link" }]);
    expect(graph.degrees.get(2)).toBe(1);
    expect(graph.degrees.get(3)).toBe(1);
    expect(graph.degrees.get(4)).toBe(0);
    expect(graph.matchedIds).toBeNull();
  });

  test("includes folders and folder lines when showFolders is true", () => {
    const graph = buildVisibleGraph(SAMPLE_MAP, { showFolders: true, query: "" });
    expect(graph.nodes.map((node) => node.id)).toEqual([1, 2, 3, 4]);
    expect(graph.edges).toHaveLength(3);
    expect(graph.degrees.get(1)).toBe(2);
    expect(graph.degrees.get(2)).toBe(2);
  });

  test("matches titles case-insensitively and returns null set when query is blank", () => {
    const blank = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "   " });
    expect(blank.matchedIds).toBeNull();

    const filtered = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "art" });
    expect(filtered.matchedIds ? [...filtered.matchedIds] : []).toEqual([3]);
  });

  test("returns direct neighbors in both directions for hover highlighting", () => {
    const neighbors = connectedNeighborIds(3, SAMPLE_MAP.edges);
    expect([...neighbors].sort((a, b) => a - b)).toEqual([2, 3]);
    expect([...connectedNeighborIds(4, SAMPLE_MAP.edges)].sort((a, b) => a - b)).toEqual([1, 4]);
  });

  test("computes bounded node radius based on degree", () => {
    const isolated = nodeRadius(0, "page");
    const hub = nodeRadius(25, "page");
    const folder = nodeRadius(0, "folder");
    expect(isolated).toBeGreaterThanOrEqual(4);
    expect(hub).toBeGreaterThan(isolated);
    expect(hub).toBeLessThanOrEqual(10);
    expect(folder).toBeGreaterThanOrEqual(isolated);
  });
});
