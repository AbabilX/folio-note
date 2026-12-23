import type { AgentLink } from "./agent-link-types";

// The tick boxes start all ticked, so we only remember what the user unticked.
export function tickedLinks(ready: AgentLink[], unticked: string[]): AgentLink[] {
  return ready.filter((link) => !unticked.includes(link.id));
}

export function toggleUnticked(unticked: string[], id: string): string[] {
  return unticked.includes(id) ? unticked.filter((other) => other !== id) : [...unticked, id];
}
