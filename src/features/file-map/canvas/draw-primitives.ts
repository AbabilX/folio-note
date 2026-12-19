import type { MapNode } from "../../../lib/types";
import { screenToWorld, type Camera, type Point } from "../model/viewport";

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

const GRID_BASE_STEP = 36;
const MAX_LABEL_CHARS = 28;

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

export function shortenTitle(title: string): string {
  const clean = title.trim() || "Untitled";
  return clean.length <= MAX_LABEL_CHARS ? clean : `${clean.slice(0, MAX_LABEL_CHARS - 1)}…`;
}

export function drawDotGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camera: Camera,
  palette: MapPalette,
) {
  let step = GRID_BASE_STEP;
  while (step * camera.scale < 22) step *= 2;
  while (step * camera.scale > 76) step /= 2;
  const topLeft = screenToWorld(0, 0, camera, width, height);
  const bottomRight = screenToWorld(width, height, camera, width, height);
  const startX = Math.floor(topLeft.x / step) * step;
  const startY = Math.floor(topLeft.y / step) * step;
  ctx.save();
  ctx.fillStyle = palette.text3;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  for (let wx = startX; wx <= bottomRight.x; wx += step) {
    const sx = (wx - camera.x) * camera.scale + width / 2;
    for (let wy = startY; wy <= bottomRight.y; wy += step) {
      const sy = (wy - camera.y) * camera.scale + height / 2;
      ctx.moveTo(sx + 1, sy);
      ctx.arc(sx, sy, 1, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.restore();
}

export function drawCurvedEdge(ctx: CanvasRenderingContext2D, a: Point, b: Point, sign: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  if (dist < 18) {
    ctx.lineTo(b.x, b.y);
  } else {
    const bend = Math.min(20, dist * 0.09) * sign;
    const cx = (a.x + b.x) / 2 - (dy / dist) * bend;
    const cy = (a.y + b.y) / 2 + (dx / dist) * bend;
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
  }
  ctx.stroke();
}

export function drawRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  width: number,
  alpha: number,
) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawNodeShape(
  ctx: CanvasRenderingContext2D,
  node: MapNode,
  x: number,
  y: number,
  radius: number,
  fill: string,
  surface: string,
) {
  if (node.kind === "folder") {
    ctx.fillStyle = surface;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (node.kind === "file") {
    const half = radius * 1.06;
    ctx.moveTo(x, y - half);
    ctx.lineTo(x + half, y);
    ctx.lineTo(x, y + half);
    ctx.lineTo(x - half, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
  ctx.fill();
}
