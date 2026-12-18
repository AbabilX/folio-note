import { modelFor } from "./agents";

export const DEFAULT_EFFORT = "medium";

export interface EffortPrefs {
  agent: string;
  models: Record<string, string>;
  effort: string;
  efforts: Record<string, string>;
}

export function effortKey(agentId: string, modelId: string): string {
  return `${agentId}:${modelId}`;
}

export function effortFor(prefs: EffortPrefs, agentId: string, modelId: string): string {
  const isActive = prefs.agent === agentId && modelFor(agentId, prefs.models) === modelId;
  if (isActive) return prefs.effort;
  return prefs.efforts[effortKey(agentId, modelId)] ?? DEFAULT_EFFORT;
}
