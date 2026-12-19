import type { FileMap, MapEdge, MapNode, NodeKind } from "../../../lib/types";
import type { FocusDepth } from "../../../stores/file-map-store";

export interface GraphFilterOptions {
  showFolders: boolean;
  showFiles?: boolean;
  hideOrphans?: boolean;
  query: string;
  focusNodeId?: number | null;
  focusDepth?: FocusDepth;
}

export interface VisibleGraph {
  nodes: MapNode[];
  edges: MapEdge[];
  degrees: Map<number, number>;
  matchedIds: Set<number> | null;
  matchedList: number[];
  activeFocusId: number | null;
}

const BASE_PAGE_RADIUS = 4.6;
const BASE_FOLDER_RADIUS = 5.8;
const MAX_DEGREE_BONUS = 4.2;
const MAX_RADIUS = 9.5;

export function neighborhoodIds(startId: number, edges: MapEdge[], depth: FocusDepth): Set<number> {
  const visited = new Set<number>([startId]);
  let frontier = [startId];
  for (let step = 0; step < depth && frontier.length > 0; step++) {
    const next: number[] = [];
    for (const current of frontier) {
      for (const edge of edges) {
        const neighbor = edge.source === current ? edge.target : edge.target === current ? edge.source : null;
        if (neighbor !== null && !visited.has(neighbor)) {
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
    }
    frontier = next;
  }
  return visited;
}

export function buildVisibleGraph(map: FileMap, options: GraphFilterOptions): VisibleGraph {
  const showFiles = options.showFiles ?? true;
  const hideOrphans = options.hideOrphans ?? false;
  const focusDepth = options.focusDepth ?? 1;

  const baseNodes = map.nodes.filter((node) => {
    if (node.kind === "folder" && !options.showFolders) return false;
    if (node.kind === "file" && !showFiles) return false;
    return true;
  });
  const baseIds = new Set(baseNodes.map((node) => node.id));
  const baseEdges = map.edges.filter(
    (edge) =>
      (options.showFolders || edge.kind === "link") &&
      baseIds.has(edge.source) &&
      baseIds.has(edge.target),
  );

  const requestedFocus = options.focusNodeId ?? null;
  const activeFocusId = requestedFocus !== null && baseIds.has(requestedFocus) ? requestedFocus : null;
  const scopedIds = activeFocusId !== null ? neighborhoodIds(activeFocusId, baseEdges, focusDepth) : baseIds;

  let nodes = baseNodes.filter((node) => scopedIds.has(node.id));
  let edges = baseEdges.filter((edge) => scopedIds.has(edge.source) && scopedIds.has(edge.target));

  const degrees = new Map<number, number>();
  for (const node of nodes) degrees.set(node.id, 0);
  for (const edge of edges) {
    degrees.set(edge.source, (degrees.get(edge.source) ?? 0) + 1);
    degrees.set(edge.target, (degrees.get(edge.target) ?? 0) + 1);
  }

  if (hideOrphans) {
    nodes = nodes.filter((node) => (degrees.get(node.id) ?? 0) > 0 || node.id === activeFocusId);
    const kept = new Set(nodes.map((node) => node.id));
    edges = edges.filter((edge) => kept.has(edge.source) && kept.has(edge.target));
  }

  const needle = options.query.trim().toLowerCase();
  const matchedList = needle
    ? nodes.filter((node) => (node.title || "Untitled").toLowerCase().includes(needle)).map((node) => node.id)
    : [];
  const matchedIds = needle ? new Set(matchedList) : null;

  return { nodes, edges, degrees, matchedIds, matchedList, activeFocusId };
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
