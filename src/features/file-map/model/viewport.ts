export interface Camera {
  x: number;
  y: number;
  scale: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface HitCircle {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 3.5;
const FIT_PADDING = 90;
const FIT_MAX_SCALE = 1.2;

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function worldToScreen(wx: number, wy: number, camera: Camera, width: number, height: number): Point {
  return {
    x: (wx - camera.x) * camera.scale + width / 2,
    y: (wy - camera.y) * camera.scale + height / 2,
  };
}

export function screenToWorld(sx: number, sy: number, camera: Camera, width: number, height: number): Point {
  return {
    x: (sx - width / 2) / camera.scale + camera.x,
    y: (sy - height / 2) / camera.scale + camera.y,
  };
}

export function zoomAtPoint(
  camera: Camera,
  factor: number,
  sx: number,
  sy: number,
  width: number,
  height: number,
): Camera {
  const nextScale = clampScale(camera.scale * factor);
  const anchor = screenToWorld(sx, sy, camera, width, height);
  return {
    x: anchor.x - (sx - width / 2) / nextScale,
    y: anchor.y - (sy - height / 2) / nextScale,
    scale: nextScale,
  };
}

export function fitBounds(points: Point[], width: number, height: number): Camera {
  if (points.length === 0) return { x: 0, y: 0, scale: 1 };
  let minX = points[0].x;
  let maxX = points[0].x;
  let minY = points[0].y;
  let maxY = points[0].y;
  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.x > maxX) maxX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.y > maxY) maxY = point.y;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  if (points.length === 1 || width <= 0 || height <= 0) return { x: cx, y: cy, scale: 1 };
  const spanX = Math.max(120, maxX - minX);
  const spanY = Math.max(120, maxY - minY);
  const availW = Math.max(100, width - FIT_PADDING * 2);
  const availH = Math.max(100, height - FIT_PADDING * 2);
  const rawScale = Math.min(availW / spanX, availH / spanY, FIT_MAX_SCALE);
  return { x: cx, y: cy, scale: clampScale(rawScale) };
}

export function hitTestNode(nodes: HitCircle[], wx: number, wy: number, scale: number): number | null {
  const extra = Math.max(8, 10 / Math.max(scale, MIN_SCALE));
  let bestId: number | null = null;
  let bestDistSq = Infinity;
  for (const node of nodes) {
    const dx = wx - node.x;
    const dy = wy - node.y;
    const limit = node.radius + extra;
    const distSq = dx * dx + dy * dy;
    if (distSq <= limit * limit && distSq < bestDistSq) {
      bestDistSq = distSq;
      bestId = node.id;
    }
  }
  return bestId;
}
