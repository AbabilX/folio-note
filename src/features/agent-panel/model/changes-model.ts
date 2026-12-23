import type { NodeKind } from "../../../lib/types";
import type { ToolCard } from "./agent-types";
import { editCardFor } from "./edit-card";
import type { ThreadMessage } from "./types";

export type ChangeAction = "created" | "edited" | "renamed" | "moved" | "trashed" | "restored" | "icon" | "pinned" | "unpinned";

export interface TurnChangeItem {
  nodeId: number;
  kind: NodeKind;
  action: ChangeAction;
  title: string;
  added: number;
  removed: number;
  spaceId?: number;
  trashed: boolean;
  tools: string[];
}

export interface UndoStep {
  nodeId: number;
  kind: NodeKind;
  action: ChangeAction;
  tool: string;
}

export interface TurnChangesSummary {
  replyId: string;
  items: TurnChangeItem[];
  undoSteps: UndoStep[];
  endedAt?: number;
}

const PAGE_EDIT_TOOLS = new Set([
  "update_page",
  "append_to_page",
  "edit_page",
  "edit_lines",
  "insert_lines",
  "delete_lines",
  "replace_section",
  "set_task",
  "edit_table_cell",
]);

const LOOK_ACTIONS: Record<string, ChangeAction> = { set_icon: "icon", pin_node: "pinned", unpin_node: "unpinned" };

function fieldsOf(input: unknown): Record<string, unknown> {
  return input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
}

function asKind(value: string | undefined, fallback: NodeKind): NodeKind {
  const lower = value?.toLowerCase();
  if (lower === "folder" || lower === "file" || lower === "page") return lower;
  return fallback;
}

interface ParsedTool {
  nodeId: number;
  kind: NodeKind;
  action: ChangeAction;
  title: string;
  added: number;
  removed: number;
  spaceId?: number;
}

function parseOutputTarget(tool: ToolCard): { kind?: NodeKind; id?: number; title?: string; spaceId?: number } {
  const out = tool.output ?? "";
  const dup = out.match(/Duplicated \w+ \d+ as (page|folder|file) (\d+) "([^"]+)"/i);
  if (dup) return { kind: asKind(dup[1], "page"), id: Number(dup[2]), title: dup[3] };
  const ren = out.match(/Renamed (page|folder|file) (\d+) to "([^"]+)"/i);
  if (ren) return { kind: asKind(ren[1], "page"), id: Number(ren[2]), title: ren[3] };
  const generic = out.match(/(?:Created|Moved|Restored|Edited|Replaced the body of|Added to the end of)\s+(page|folder|file)\s+(\d+)\s+"([^"]+)"/i);
  const spaceMatch = out.match(/to space (\d+)/i);
  const spaceId = spaceMatch ? Number(spaceMatch[1]) : undefined;
  if (generic) return { kind: asKind(generic[1], "page"), id: Number(generic[2]), title: generic[3], spaceId };
  const plain = out.match(/(page|folder|file)\s+(\d+)\s+"([^"]+)"/i);
  if (plain) return { kind: asKind(plain[1], "page"), id: Number(plain[2]), title: plain[3], spaceId };
  return { spaceId };
}

function parseTool(tool: ToolCard, titleOf: (id: number) => string | undefined): ParsedTool | null {
  const name = tool.folio_tool;
  if (!name || tool.status !== "completed") return null;
  const fields = fieldsOf(tool.input);
  const parsed = parseOutputTarget(tool);
  const inputId = typeof fields.page_id === "number" ? fields.page_id : typeof fields.node_id === "number" ? fields.node_id : undefined;
  const nodeId = name === "duplicate_node" || name === "add_database_row" || name.startsWith("create_") ? (parsed.id ?? inputId) : (inputId ?? parsed.id);
  if (nodeId === undefined) return null;

  const fallbackKind: NodeKind =
    name === "create_folder" ? "folder" : name === "create_file" || name === "write_file" ? "file" : "page";
  const kind = parsed.kind ?? fallbackKind;
  const fieldTitle = typeof fields.title === "string" ? fields.title : typeof fields.name === "string" ? fields.name : undefined;
  const title = parsed.title || fieldTitle || titleOf(nodeId) || `#${nodeId}`;
  const card = editCardFor(tool, titleOf);
  const added = card?.added ?? 0;
  const removed = card?.removed ?? 0;

  if (name === "create_page" || name === "create_folder" || name === "create_file" || name === "duplicate_node" || name === "create_from_template" || name === "create_database" || name === "add_database_row") {
    return { nodeId, kind, action: "created", title, added, removed };
  }
  if (name === "rename_node") return { nodeId, kind, action: "renamed", title, added: 0, removed: 0 };
  if (name === "move_node") return { nodeId, kind, action: "moved", title, added: 0, removed: 0, spaceId: parsed.spaceId };
  if (name === "trash_node") return { nodeId, kind, action: "trashed", title, added: 0, removed: 0 };
  if (name === "restore_node") return { nodeId, kind, action: "restored", title, added: 0, removed: 0 };
  const look = LOOK_ACTIONS[name];
  if (look) return { nodeId, kind, action: look, title, added: 0, removed: 0 };
  if (name === "write_file" || PAGE_EDIT_TOOLS.has(name)) {
    return { nodeId, kind: card?.kind ?? kind, action: "edited", title, added, removed };
  }
  return null;
}

export function collectTurnChanges(
  messages: ThreadMessage[],
  titleOf: (id: number) => string | undefined,
): TurnChangesSummary | null {
  const latest = [...messages].reverse().find((message) => message.role === "agent");
  if (!latest || latest.role !== "agent" || latest.running) return null;

  const byNode = new Map<number, TurnChangeItem>();
  const rawSteps: UndoStep[] = [];
  const editedPages = new Set<number>();

  for (const part of latest.parts) {
    if (part.type !== "tool") continue;
    const change = parseTool(part.tool, titleOf);
    if (!change) continue;

    const existing = byNode.get(change.nodeId);
    if (existing) {
      existing.title = change.title;
      existing.action = change.action;
      existing.added += change.added;
      existing.removed += change.removed;
      existing.trashed = change.action === "trashed";
      if (change.spaceId !== undefined) existing.spaceId = change.spaceId;
      existing.tools.push(part.tool.folio_tool ?? "");
    } else {
      byNode.set(change.nodeId, {
        nodeId: change.nodeId,
        kind: change.kind,
        action: change.action,
        title: change.title,
        added: change.added,
        removed: change.removed,
        spaceId: change.spaceId,
        trashed: change.action === "trashed",
        tools: [part.tool.folio_tool ?? ""],
      });
    }

    if (change.action === "edited" && change.kind === "page") {
      if (editedPages.has(change.nodeId)) continue;
      editedPages.add(change.nodeId);
    }
    rawSteps.push({ nodeId: change.nodeId, kind: change.kind, action: change.action, tool: part.tool.folio_tool ?? "" });
  }

  const items = [...byNode.values()];
  if (items.length === 0) return null;
  return { replyId: latest.id, items, undoSteps: rawSteps.reverse(), endedAt: latest.endedAt };
}
