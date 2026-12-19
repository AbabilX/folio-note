import { describe, expect, test } from "bun:test";
import type { FileMap, MapNode } from "../../../lib/types";
import { buildVisibleGraph, connectedNeighborIds, neighborhoodIds, nodeRadius } from "./filter-graph";

function makeNode(id: number, kind: MapNode["kind"], title: string, parentId: number | null = null): MapNode {
  return { id, space_id: 1, parent_id: parentId, kind, title, icon: "", attachment_id: kind === "file" ? `att-${id}` : null };
}

const SAMPLE_MAP: FileMap = {
  nodes: [
    makeNode(1, "folder", "Work"),
    makeNode(2, "page", "Report", 1),
    makeNode(3, "page", "Artifact"),
    makeNode(4, "file", "spec.pdf", 1),
    makeNode(5, "page", "Summary"),
    makeNode(6, "page", "Orphan"),
  ],
  edges: [
    { source: 1, target: 2, kind: "folder" },
    { source: 1, target: 4, kind: "folder" },
    { source: 2, target: 3, kind: "link" },
    { source: 3, target: 5, kind: "link" },
  ],
};

describe("buildVisibleGraph", () => {
  test("hides folders and folder edges by default while keeping pages, files, and links", () => {
    const graph = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "" });
    expect(graph.nodes.map((node) => node.id)).toEqual([2, 3, 4, 5, 6]);
    expect(graph.edges).toEqual([
      { source: 2, target: 3, kind: "link" },
      { source: 3, target: 5, kind: "link" },
    ]);
    expect(graph.degrees.get(3)).toBe(2);
    expect(graph.degrees.get(6)).toBe(0);
    expect(graph.matchedIds).toBeNull();
    expect(graph.matchedList).toEqual([]);
  });

  test("filters files and hides unlinked orphan nodes when requested", () => {
    const noFiles = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, showFiles: false, query: "" });
    expect(noFiles.nodes.map((node) => node.id)).toEqual([2, 3, 5, 6]);

    const connectedOnly = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, hideOrphans: true, query: "" });
    expect(connectedOnly.nodes.map((node) => node.id)).toEqual([2, 3, 5]);
  });

  test("supports 1-hop and 2-hop local focus neighborhoods and keeps isolated focus node", () => {
    expect([...neighborhoodIds(2, SAMPLE_MAP.edges.filter((e) => e.kind === "link"), 1)].sort((a, b) => a - b)).toEqual([2, 3]);
    expect([...neighborhoodIds(2, SAMPLE_MAP.edges.filter((e) => e.kind === "link"), 2)].sort((a, b) => a - b)).toEqual([2, 3, 5]);

    const oneHop = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "", focusNodeId: 2, focusDepth: 1 });
    expect(oneHop.nodes.map((node) => node.id)).toEqual([2, 3]);
    expect(oneHop.activeFocusId).toBe(2);

    const isolatedFocus = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, hideOrphans: true, query: "", focusNodeId: 6, focusDepth: 1 });
    expect(isolatedFocus.nodes.map((node) => node.id)).toEqual([6]);

    const missingFocus = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "", focusNodeId: 999, focusDepth: 1 });
    expect(missingFocus.activeFocusId).toBeNull();
    expect(missingFocus.nodes.length).toBe(5);
  });

  test("matches titles case-insensitively and returns ordered matchedList", () => {
    const filtered = buildVisibleGraph(SAMPLE_MAP, { showFolders: false, query: "r" });
    expect(filtered.matchedList).toEqual([2, 3, 5, 6]);
    expect(filtered.matchedIds?.size).toBe(4);
  });

  test("returns direct neighbors in both directions and bounded node radius", () => {
    expect([...connectedNeighborIds(3, SAMPLE_MAP.edges)].sort((a, b) => a - b)).toEqual([2, 3, 5]);
    const isolated = nodeRadius(0, "page");
    const hub = nodeRadius(25, "page");
    expect(isolated).toBeGreaterThanOrEqual(4);
    expect(hub).toBeGreaterThan(isolated);
    expect(hub).toBeLessThanOrEqual(10);
  });
});
