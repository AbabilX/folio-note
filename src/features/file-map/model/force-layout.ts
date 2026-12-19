import type { MapEdge, MapNode } from "../../../lib/types";

export interface LayoutNode {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx: number | null;
  fy: number | null;
}

export interface LayoutEdge {
  sourceIndex: number;
  targetIndex: number;
  kind: MapEdge["kind"];
}

export interface ForceLayout {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  indexById: Map<number, number>;
  alpha: number;
  active: boolean;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SEED_SPACING = 48;
const GRAVITY = 0.024;
const REPULSION = 2600;
const MIN_DIST_SQ = 120;
const MAX_REPEL_DIST_SQ = 180000;
const LINK_DISTANCE = 115;
const FOLDER_DISTANCE = 88;
const SPRING_STRENGTH = 0.085;
const DAMPING = 0.82;
const MAX_SPEED = 24;
const ALPHA_DECAY = 0.965;
const ALPHA_MIN = 0.005;
const MAX_SETTLE_STEPS = 220;

function seedPosition(index: number, id: number): { x: number; y: number } {
  const angle = index * GOLDEN_ANGLE + (id % 7) * 0.13;
  const radius = SEED_SPACING * Math.sqrt(index + 1);
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

export function createLayout(items: MapNode[], edges: MapEdge[], previous?: LayoutNode[]): ForceLayout {
  const prevById = new Map<number, LayoutNode>();
  if (previous) {
    for (const item of previous) prevById.set(item.id, item);
  }
  const indexById = new Map<number, number>();
  const nodes: LayoutNode[] = items.map((item, index) => {
    indexById.set(item.id, index);
    const old = prevById.get(item.id);
    if (old && Number.isFinite(old.x) && Number.isFinite(old.y)) {
      return { id: item.id, x: old.x, y: old.y, vx: 0, vy: 0, fx: old.fx, fy: old.fy };
    }
    const seeded = seedPosition(index, item.id);
    return { id: item.id, x: seeded.x, y: seeded.y, vx: 0, vy: 0, fx: null, fy: null };
  });
  const layoutEdges: LayoutEdge[] = [];
  for (const edge of edges) {
    const sourceIndex = indexById.get(edge.source);
    const targetIndex = indexById.get(edge.target);
    if (sourceIndex !== undefined && targetIndex !== undefined && sourceIndex !== targetIndex) {
      layoutEdges.push({ sourceIndex, targetIndex, kind: edge.kind });
    }
  }
  const hasNodes = nodes.length > 0;
  return { nodes, edges: layoutEdges, indexById, alpha: hasNodes ? 1 : 0, active: hasNodes };
}

export function stepLayout(layout: ForceLayout): boolean {
  if (!layout.active || layout.nodes.length === 0) {
    layout.active = false;
    return false;
  }
  const { nodes, edges, alpha } = layout;
  const count = nodes.length;

  for (let i = 0; i < count; i++) {
    const a = nodes[i];
    a.vx -= a.x * GRAVITY * alpha;
    a.vy -= a.y * GRAVITY * alpha;
    for (let j = i + 1; j < count; j++) {
      const b = nodes[j];
      const dx = b.x - a.x || 0.01;
      const dy = b.y - a.y || 0.01;
      const distSq = dx * dx + dy * dy;
      if (distSq > MAX_REPEL_DIST_SQ) continue;
      const safeDistSq = Math.max(distSq, MIN_DIST_SQ);
      const force = (REPULSION * alpha) / safeDistSq;
      const dist = Math.sqrt(safeDistSq);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx -= fx;
      a.vy -= fy;
      b.vx += fx;
      b.vy += fy;
    }
  }

  for (const edge of edges) {
    const a = nodes[edge.sourceIndex];
    const b = nodes[edge.targetIndex];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    const targetDist = edge.kind === "folder" ? FOLDER_DISTANCE : LINK_DISTANCE;
    const pull = (dist - targetDist) * SPRING_STRENGTH * alpha;
    const fx = (dx / dist) * pull;
    const fy = (dy / dist) * pull;
    a.vx += fx;
    a.vy += fy;
    b.vx -= fx;
    b.vy -= fy;
  }

  for (const node of nodes) {
    if (node.fx !== null && node.fy !== null) {
      node.x = node.fx;
      node.y = node.fy;
      node.vx = 0;
      node.vy = 0;
      continue;
    }
    node.vx *= DAMPING;
    node.vy *= DAMPING;
    const speed = Math.hypot(node.vx, node.vy);
    if (speed > MAX_SPEED) {
      node.vx = (node.vx / speed) * MAX_SPEED;
      node.vy = (node.vy / speed) * MAX_SPEED;
    }
    const nextX = node.x + node.vx;
    const nextY = node.y + node.vy;
    if (Number.isFinite(nextX) && Number.isFinite(nextY)) {
      node.x = nextX;
      node.y = nextY;
    }
  }

  layout.alpha *= ALPHA_DECAY;
  if (layout.alpha < ALPHA_MIN) {
    layout.alpha = 0;
    layout.active = false;
  }
  return layout.active;
}

export function settleLayout(layout: ForceLayout, maxSteps = MAX_SETTLE_STEPS): void {
  for (let i = 0; i < maxSteps && layout.active; i++) stepLayout(layout);
  layout.alpha = 0;
  layout.active = false;
}

export function reheatLayout(layout: ForceLayout, alpha = 0.35): void {
  if (layout.nodes.length === 0) return;
  layout.alpha = Math.max(layout.alpha, alpha);
  layout.active = true;
}

export function pinNode(layout: ForceLayout, id: number, x: number, y: number): void {
  const index = layout.indexById.get(id);
  if (index === undefined) return;
  const node = layout.nodes[index];
  node.fx = x;
  node.fy = y;
  node.x = x;
  node.y = y;
  node.vx = 0;
  node.vy = 0;
}

export function unpinNode(layout: ForceLayout, id: number): void {
  const index = layout.indexById.get(id);
  if (index === undefined) return;
  const node = layout.nodes[index];
  node.fx = null;
  node.fy = null;
}
