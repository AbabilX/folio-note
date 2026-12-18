export interface Point {
  x: number;
  y: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

function centerOf(box: Box): Point {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function distance(from: Point, to: Point): number {
  return Math.hypot(from.x - to.x, from.y - to.y);
}

export function targetIndexFor(point: Point, cellRects: Box[]): number {
  let bestIndex = 0;
  let bestDistance = Infinity;
  cellRects.forEach((cell, index) => {
    const cellDistance = distance(point, centerOf(cell));
    if (cellDistance < bestDistance) {
      bestDistance = cellDistance;
      bestIndex = index;
    }
  });
  return bestIndex;
}

export function slotAfterMove(index: number, from: number, to: number): number {
  if (from < to && index > from && index <= to) return index - 1;
  if (from > to && index >= to && index < from) return index + 1;
  return index;
}

export function reorder<Item>(list: Item[], from: number, to: number): Item[] {
  const result = [...list];
  const [moved] = result.splice(from, 1);
  result.splice(Math.min(to, result.length), 0, moved);
  return result;
}

export function movedPastThreshold(start: Point, now: Point, threshold: number): boolean {
  return distance(start, now) > threshold;
}

export function isOutsideGrid(point: Point, grid: Box, margin: number): boolean {
  const tooFarLeft = point.x < grid.left - margin;
  const tooFarRight = point.x > grid.left + grid.width + margin;
  const tooFarUp = point.y < grid.top - margin;
  const tooFarDown = point.y > grid.top + grid.height + margin;
  return tooFarLeft || tooFarRight || tooFarUp || tooFarDown;
}

export function shiftBetween(from: Box, to: Box): Point {
  return { x: to.left - from.left, y: to.top - from.top };
}

export function nextKeyboardIndex(index: number, step: number, count: number): number {
  return Math.max(0, Math.min(count - 1, index + step));
}
