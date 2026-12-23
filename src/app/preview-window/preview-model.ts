import type { Space } from "../../lib/types";

export function isPreviewWindow(search: string): boolean {
  return /^\d+$/.test(new URLSearchParams(search).get("preview") ?? "");
}

/** Save goes to the space the main window shows, else the first space. */
export function defaultSaveSpace(spaces: Space[], shownSpaceId: number | null): number | null {
  if (spaces.some((space) => space.id === shownSpaceId)) return shownSpaceId;
  return spaces[0]?.id ?? null;
}

export interface SavedPageTarget {
  spaceId: number;
  nodeId: number;
}

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

/** The payload of the "folio://open-node" event sent after a preview is saved. */
export function savedPageTarget(payload: unknown): SavedPageTarget | null {
  if (typeof payload !== "object" || payload === null) return null;
  const { space_id: spaceId, node_id: nodeId } = payload as Record<string, unknown>;
  return isId(spaceId) && isId(nodeId) ? { spaceId, nodeId } : null;
}
