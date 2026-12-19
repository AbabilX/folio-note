import type { MapNode } from "../../../lib/types";
import { connectedNeighborIds, nodeRadius, type VisibleGraph } from "../model/filter-graph";
import type { ForceLayout } from "../model/force-layout";
import { worldToScreen, type Camera } from "../model/viewport";

export interface MapPalette {
  bg: string;
  surface: string;
  text: string;
  text2: string;
  text3: string;
  border: string;
  accent: string;
  font: string;
}

export interface DrawParams {
  width: number;
  height: number;
  dpr: number;
  camera: Camera;
  graph: VisibleGraph;
  layout: ForceLayout;
  hoveredId: number | null;
  selectedId: number | null;
  palette: MapPalette;
}

const MAX_LABEL_CHARS = 28;
const MIN_LABEL_SCALE = 0.45;
const LABEL_FONT_PX = 11.5;

export function readMapPalette(element: HTMLElement): MapPalette {
  const style = getComputedStyle(element);
  const read = (token: string, fallback: string) => style.getPropertyValue(token).trim() || fallback;
  return {
    bg: read("--bg", "#17181c"),
    surface: read("--surface", "#1f2126"),
    text: read("--text", "#e8eaef"),
    text2: read("--text-2", "#a7adb9"),
    text3: read("--text-3", "#6f7583"),
    border: read("--border", "#2f3239"),
    accent: read("--accent", "#3b6ef5"),
    font: read("--font", "sans-serif"),
  };
}

function shortenTitle(title: string): string {
  const clean = title.trim() || "Untitled";
  if (clean.length <= MAX_LABEL_CHARS) return clean;
  return `${clean.slice(0, MAX_LABEL_CHARS - 1)}…`;
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  node: MapNode,
  x: number,
  y: number,
  radius: number,
  active: boolean,
  hovered: boolean,
  highlighted: boolean,
  palette: MapPalette,
) {
  if (hovered) {
    ctx.save();
    ctx.globalAlpha *= 0.24;
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (active && !hovered) {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (node.kind === "folder") {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = hovered || highlighted ? palette.accent : palette.text2;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (node.kind === "file") {
    const half = radius * 1.05;
    ctx.fillStyle = hovered ? palette.accent : highlighted ? palette.text : palette.text3;
    ctx.beginPath();
    ctx.moveTo(x, y - half);
    ctx.lineTo(x + half, y);
    ctx.lineTo(x, y + half);
    ctx.lineTo(x - half, y);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.fillStyle = hovered ? palette.accent : highlighted ? palette.text : palette.text3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGraph(ctx: CanvasRenderingContext2D, params: DrawParams): void {
  const { width, height, dpr, camera, graph, layout, hoveredId, selectedId, palette } = params;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  if (layout.nodes.length === 0) {
    ctx.restore();
    return;
  }

  const focusIds = hoveredId !== null ? connectedNeighborIds(hoveredId, graph.edges) : null;
  const matchedIds = graph.matchedIds;
  const screenPos = layout.nodes.map((node) => worldToScreen(node.x, node.y, camera, width, height));

  for (const edge of layout.edges) {
    const a = screenPos[edge.sourceIndex];
    const b = screenPos[edge.targetIndex];
    const sourceId = layout.nodes[edge.sourceIndex].id;
    const targetId = layout.nodes[edge.targetIndex].id;
    const isHoveredEdge = hoveredId !== null && (sourceId === hoveredId || targetId === hoveredId);
    const isDimmedByHover = focusIds !== null && !isHoveredEdge;
    const isDimmedByQuery = matchedIds !== null && !matchedIds.has(sourceId) && !matchedIds.has(targetId);

    ctx.save();
    if (edge.kind === "folder") ctx.setLineDash([3, 4]);
    ctx.strokeStyle = isHoveredEdge ? palette.accent : palette.text3;
    ctx.lineWidth = isHoveredEdge ? 1.4 : 1;
    ctx.globalAlpha = isHoveredEdge ? 0.78 : isDimmedByHover || isDimmedByQuery ? 0.08 : edge.kind === "folder" ? 0.2 : 0.28;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  const scaleFactor = Math.max(0.72, Math.min(1.35, Math.sqrt(camera.scale)));
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));

  for (let i = 0; i < layout.nodes.length; i++) {
    const pos = screenPos[i];
    if (pos.x < -80 || pos.x > width + 80 || pos.y < -80 || pos.y > height + 80) continue;
    const id = layout.nodes[i].id;
    const node = nodeById.get(id);
    if (!node) continue;

    const hovered = hoveredId === id;
    const neighbor = focusIds !== null && focusIds.has(id);
    const matched = matchedIds !== null && matchedIds.has(id);
    const dimmed = (focusIds !== null && !neighbor) || (matchedIds !== null && !matched && !hovered);
    const radius = nodeRadius(graph.degrees.get(id) ?? 0, node.kind) * scaleFactor;

    ctx.save();
    ctx.globalAlpha = dimmed ? 0.2 : 1;
    drawDot(ctx, node, pos.x, pos.y, radius, selectedId === id, hovered, neighbor || matched, palette);

    const showLabel = hovered || matched || camera.scale >= MIN_LABEL_SCALE;
    if (showLabel) {
      ctx.font = `${hovered ? 500 : 400} ${LABEL_FONT_PX}px ${palette.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = hovered || matched ? palette.text : palette.text2;
      ctx.globalAlpha = dimmed ? 0.16 : hovered ? 1 : 0.86;
      ctx.fillText(shortenTitle(node.title), pos.x, pos.y + radius + 6);
    }
    ctx.restore();
  }

  ctx.restore();
}
