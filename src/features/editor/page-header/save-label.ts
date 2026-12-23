import type { SaveStatus } from "../hooks/save-scheduler";

export function saveLabel(status: SaveStatus): string {
  if (status === "pending" || status === "saving") return "Saving…";
  if (status === "saved") return "Saved";
  if (status === "error" || status === "conflict") return "Not saved";
  return "";
}
