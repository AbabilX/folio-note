import { AGENT_OPTIONS, agentOption } from "./agents";
import type { FoundAgent } from "./types";

export function isInstalled(agentId: string, found: FoundAgent[]): boolean {
  const command = agentOption(agentId).command;
  return found.some((item) => item.name === command && item.found);
}

export function pickAgent(saved: string, found: FoundAgent[]): string {
  const usable = AGENT_OPTIONS.filter((agent) => agent.supported && isInstalled(agent.id, found));
  if (usable.some((agent) => agent.id === saved)) return saved;
  return usable[0]?.id ?? saved;
}
