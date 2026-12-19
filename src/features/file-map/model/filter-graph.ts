import type { FileMap, MapEdge, MapNode, NodeKind } from "../../../lib/types";

export interface GraphFilterOptions {
  showFolders: boolean;
  query: string;
}

export interface VisibleGraph {
  nodes: MapNode[];
  edges: MapEdge[];
  degrees: Map<number, number>;
  matchedIds: Set<number> | null;
}

const BASE_PAGE_RADIUS = 4.6;
const BASE_FOLDER_RADIUS = 5.8;
const MAX_DEGREE_BONUS = 4.2;
const MAX_RADIUS = 9.5;

export function buildVisibleGraph(map: FileMap, options: GraphFilterOptions): VisibleGraph {
  const nodes = options.showFolders ? map.nodes : map.nodes.filter((node) => node.kind !== "folder");
  const visibleIds = new Set(nodes.map((node) => node.id));
  const edges = map.edges.filter(
    (edge) =>
      (options.showFolders || edge.kind === "link") &&
      visibleIds.has(edge.source) &&
      visibleIds.has(edge.target),
  );
  const degrees = new Map<number, number>();
  for (const node of nodes) degrees.set(node.id, 0);
  for (const edge of edges) {
    degrees.set(edge.source, (degrees.get(edge.source) ?? 0) + 1);
    degrees.set(edge.target, (degrees.get(edge.target) ?? 0) + 1);
  }
  const needle = options.query.trim().toLowerCase();
  const matchedIds = needle
    ? new Set(nodes.filter((node) => (node.title || "Untitled").toLowerCase().includes(needle)).map((node) => node.id))
    : null;
  return { nodes, edges, degrees, matchedIds };
}

export function connectedNeighborIds(nodeId: number, edges: MapEdge[]): Set<number> {
  const ids = new Set<number>([nodeId]);
  for (const edge of edges) {
    if (edge.source === nodeId) ids.add(edge.target);
    else if (edge.target === nodeId) ids.add(edge.source);
  }
  return ids;
}

export function nodeRadius(degree: number, kind: NodeKind): number {
  const base = kind === "folder" ? BASE_FOLDER_RADIUS : BASE_PAGE_RADIUS;
  const bonus = Math.min(MAX_DEGREE_BONUS, Math.sqrt(Math.max(0, degree)) * 1.15);
  return Math.min(MAX_RADIUS, base + bonus);
}
