import { localDate } from "../../daily-note/model/local-clock";
import type { ContextItem } from "./types";

export interface WorkspaceContext {
  spaceId: number;
  spaceName: string;
  openNode?: { id: number; kind: string; title: string } | null;
  userName?: string;
  now?: Date;
}

export function buildPrompt(text: string, context: ContextItem[], workspace?: WorkspaceContext | null): string {
  const trimmed = text.trim();
  if (context.length === 0 && !workspace) return trimmed;
  const lines: string[] = [];
  if (workspace) {
    lines.push("Current Folio Note view:");
    if (workspace.now) lines.push(`- Today is ${workspace.now.toLocaleDateString("en-US", { weekday: "long" })}, ${localDate(workspace.now)}.`);
    lines.push(`- Active space: [space ${workspace.spaceId}] ${workspace.spaceName || "Space"}`);
    if (workspace.openNode) {
      const node = workspace.openNode;
      lines.push(`- Open ${node.kind}: ${node.title || "Untitled"} (${node.kind} id ${node.id})`);
    }
    if (workspace.userName) lines.push(`- The user's name is ${workspace.userName}.`);
  }
  if (context.length > 0) {
    if (lines.length > 0) lines.push("");
    lines.push("The user attached these (read them with the Folio Note tools):");
    for (const item of context) {
      const label = `${item.title || "Untitled"} (${item.kind ?? "page"} id ${item.id})`;
      if (item.excerpt) {
        lines.push(`- ${label}, selected excerpt:`, '"""', item.excerpt, '"""');
      } else {
        lines.push(`- ${label}`);
      }
    }
  }
  lines.push("", trimmed);
  return lines.join("\n");
}

export function threadTitle(text: string): string {
  const firstLine = text.trim().split("\n")[0].trim();
  return firstLine ? firstLine.slice(0, 60) : "New thread";
}
