import type { Space } from "../types";

// Same rule as the backend: take the space out, put it back at `index` (clamped), renumber from 0.
export function reorderSpaces(spaces: Space[], id: number, index: number): Space[] {
  const moving = spaces.find((space) => space.id === id);
  if (!moving) return spaces;
  const others = spaces.filter((space) => space.id !== id);
  const target = Math.min(Math.max(index, 0), others.length);
  const reordered = [...others.slice(0, target), moving, ...others.slice(target)];
  return reordered.map((space, position) => ({ ...space, position }));
}

// Where a space lands when moved one step; null when it is already at that end.
export function neighbourIndex(spaces: Space[], id: number, direction: 1 | -1): number | null {
  const index = spaces.findIndex((space) => space.id === id);
  if (index === -1) return null;
  const target = index + direction;
  return target < 0 || target >= spaces.length ? null : target;
}
