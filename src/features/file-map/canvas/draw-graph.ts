import { connectedNeighborIds, nodeRadius, type VisibleGraph } from "../model/filter-graph";
import type { ForceLayout } from "../model/force-layout";
import { worldToScreen, type Camera } from "../model/viewport";
import { drawCurvedEdge, drawDotGrid, drawNodeShape, drawRing, shortenTitle, type MapPalette } from "./draw-primitives";

export { readMapPalette, type MapPalette } from "./draw-primitives";

export interface DrawParams {
  width: number;
  height: number;
  dpr: number;
  camera: Camera;
  graph: VisibleGraph;
  layout: ForceLayout;
  hoveredId: number | null;
  selectedId: number | null;
  searchTargetId: number | null;
  spaceTints: Map<number, string> | null;
  palette: MapPalette;
}

const LABEL_FONT_PX = 11.5;

export function drawGraph(ctx: CanvasRenderingContext2D, params: DrawParams): void {
  const { width, height, dpr, camera, graph, layout, hoveredId, selectedId, searchTargetId, spaceTints, palette } = params;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);
  drawDotGrid(ctx, width, height, camera, palette);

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
    const isDimmed = (focusIds !== null && !isHoveredEdge) || (matchedIds !== null && !matchedIds.has(sourceId) && !matchedIds.has(targetId));

    ctx.save();
    if (edge.kind === "folder") ctx.setLineDash([3, 4]);
    ctx.strokeStyle = isHoveredEdge ? palette.accent : palette.text3;
    ctx.lineWidth = isHoveredEdge ? 1.5 : 1;
    ctx.globalAlpha = isHoveredEdge ? 0.78 : isDimmed ? 0.07 : edge.kind === "folder" ? 0.2 : 0.28;
    drawCurvedEdge(ctx, a, b, (sourceId + targetId) % 2 === 0 ? 1 : -1);
    ctx.restore();
  }

  const scaleFactor = Math.max(0.72, Math.min(1.35, Math.sqrt(camera.scale)));
  const lodAlpha = Math.max(0, Math.min(1, (camera.scale - 0.38) / 0.27));
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));

  for (let i = 0; i < layout.nodes.length; i++) {
    const pos = screenPos[i];
    if (pos.x < -90 || pos.x > width + 90 || pos.y < -90 || pos.y > height + 90) continue;
    const id = layout.nodes[i].id;
    const node = nodeById.get(id);
    if (!node) continue;

    const hovered = hoveredId === id;
    const isSearchTarget = searchTargetId === id;
    const isFocusAnchor = graph.activeFocusId === id;
    const neighbor = focusIds !== null && focusIds.has(id);
    const matched = matchedIds !== null && matchedIds.has(id);
    const dimmed = (focusIds !== null && !neighbor) || (matchedIds !== null && !matched && !hovered);
    const radius = nodeRadius(graph.degrees.get(id) ?? 0, node.kind) * scaleFactor;
    const tint = spaceTints?.get(node.space_id);

    ctx.save();
    ctx.globalAlpha = dimmed ? 0.18 : 1;

    if (tint && !hovered) drawRing(ctx, pos.x, pos.y, radius + 3.8, tint, 2, 0.32);
    if (hovered || isSearchTarget) {
      ctx.save();
      ctx.globalAlpha *= 0.22;
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius + (hovered ? 7 : 6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (isFocusAnchor || (selectedId === id && !hovered)) {
      drawRing(ctx, pos.x, pos.y, radius + 3.4, palette.accent, isFocusAnchor ? 1.8 : 1.4, 0.9);
    }

    const fill = hovered || isSearchTarget ? palette.accent : neighbor || matched ? palette.text : tint ?? palette.text3;
    drawNodeShape(ctx, node, pos.x, pos.y, radius, fill, palette.surface);

    const priority = hovered || isSearchTarget || matched || isFocusAnchor;
    const labelAlpha = priority ? 1 : lodAlpha * 0.86;
    if (labelAlpha > 0.03) {
      ctx.font = `${priority ? 500 : 400} ${LABEL_FONT_PX}px ${palette.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = priority ? palette.text : palette.text2;
      ctx.globalAlpha = dimmed ? 0.14 : labelAlpha;
      ctx.fillText(shortenTitle(node.title), pos.x, pos.y + radius + 6);
    }
    ctx.restore();
  }

  ctx.restore();
}
