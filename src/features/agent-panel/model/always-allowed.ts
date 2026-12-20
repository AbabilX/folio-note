import type { SessionInfo } from "./agent-types";

const NOTES_PREFIX = /^mcp__(folio|cairn)__/;

export function allowedToolLabels(session: SessionInfo | null): string[] {
  return (session?.always_allowed ?? []).map((tool) => (NOTES_PREFIX.test(tool) ? tool.replace(NOTES_PREFIX, "").replace(/_/g, " ") : tool));
}
