export interface ZoomView {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export const FIT_VIEW: ZoomView = { scale: 1, x: 0, y: 0 };

const MAX_REAL_SCALE = 8;

export function fitScale(image: Size, container: Size): number {
  if (image.width <= 0 || image.height <= 0) return 1;
  return Math.min(1, container.width / image.width, container.height / image.height);
}

function largestScale(fitRatio: number): number {
  return Math.max(1, MAX_REAL_SCALE / Math.max(fitRatio, 0.0001));
}

export function zoomAround(view: ZoomView, factor: number, point: { x: number; y: number }, fitRatio: number): ZoomView {
  const scale = Math.min(Math.max(view.scale * factor, 1), largestScale(fitRatio));
  if (scale === 1) return FIT_VIEW;
  const ratio = scale / view.scale;
  return { scale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio };
}

function limit(value: number, edge: number): number {
  return Math.min(Math.max(value, -edge), edge);
}

export function clampPan(view: ZoomView, fitted: Size, container: Size): ZoomView {
  if (view.scale <= 1) return FIT_VIEW;
  const edgeX = Math.max(0, (fitted.width * view.scale - container.width) / 2);
  const edgeY = Math.max(0, (fitted.height * view.scale - container.height) / 2);
  return { scale: view.scale, x: limit(view.x, edgeX), y: limit(view.y, edgeY) };
}

export function zoomPercent(view: ZoomView, fitRatio: number): number {
  return Math.round(view.scale * fitRatio * 100);
}

export function toggleFitOrActual(view: ZoomView, fitRatio: number): ZoomView {
  if (view.scale > 1.001) return FIT_VIEW;
  const actual = 1 / Math.max(fitRatio, 0.0001);
  return { scale: actual > 1.001 ? actual : 2, x: 0, y: 0 };
}
