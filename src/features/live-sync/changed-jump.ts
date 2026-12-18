export type JumpDirection = "above" | "below";

interface Edges {
  top: number;
  bottom: number;
}

export function jumpDirection(block: Edges, view: Edges): JumpDirection | null {
  if (block.top >= view.bottom) return "below";
  if (block.bottom <= view.top) return "above";
  return null;
}
