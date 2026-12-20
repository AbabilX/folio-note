import type { AgentChange, PageVersion } from "../../../lib/types";

const SNAPSHOT_TOOLS = new Set(["create_page", "create_from_template", "open_daily_note"]);

export const BODY_TOOLS = new Set([
  ...SNAPSHOT_TOOLS,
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

export interface TurnBodies {
  before: string;
  after: string;
  firstAt: number;
  lastAt: number;
}

export function bodyOf(tool: string, raw: string): string {
  if (!SNAPSHOT_TOOLS.has(tool) || raw === "") return raw;
  try {
    const value = JSON.parse(raw);
    return typeof value?.content === "string" ? value.content : "";
  } catch {
    return "";
  }
}

export function pickTurnBodies(newestFirst: AgentChange[], turnTools: string[]): TurnBodies | null {
  const entries = newestFirst.filter((entry) => BODY_TOOLS.has(entry.tool));
  const taken: AgentChange[] = [];
  for (const tool of [...turnTools].reverse()) {
    const next = entries[taken.length];
    if (next && next.tool === tool) taken.push(next);
  }
  if (taken.length === 0) return null;
  const newest = taken[0];
  const oldest = taken[taken.length - 1];
  return { before: bodyOf(oldest.tool, oldest.before), after: bodyOf(newest.tool, newest.after), firstAt: oldest.created_at, lastAt: newest.created_at };
}

export function beforeVersionCandidates(newestFirst: PageVersion[], firstAt: number, limit = 3): number[] {
  return newestFirst
    .filter((version) => version.created_at <= firstAt)
    .slice(0, limit)
    .map((version) => version.id);
}
