import type { ModelInfo } from "@anthropic-ai/claude-agent-sdk";
import type { AgentOption, SessionInfo } from "./types";

export const MODES = [
  { id: "default", name: "Ask before changes" },
  { id: "acceptEdits", name: "Accept file edits" },
  { id: "plan", name: "Plan only" },
];

export type Choices = { model: string; effort: string; mode: string };

export function effortsOf(models: ModelInfo[], model: string): string[] {
  const found = models.find((entry) => entry.value === model) ?? models[0];
  return found?.supportedEffortLevels ?? [];
}

export function buildOptions(models: ModelInfo[], choices: Choices): AgentOption[] {
  const options: AgentOption[] = [];
  if (models.length) {
    options.push({
      id: "model",
      name: "Model",
      category: "model",
      current: choices.model || models[0].value,
      values: models.map((entry) => ({ id: entry.value, name: entry.displayName || entry.value, description: entry.description ?? "" })),
    });
  }
  const efforts = effortsOf(models, choices.model);
  if (efforts.length) {
    options.push({
      id: "thought_level",
      name: "Effort",
      category: "thought_level",
      current: efforts.includes(choices.effort) ? choices.effort : "default",
      values: [{ id: "default", name: "Default" }, ...efforts.map((effort) => ({ id: effort, name: effort[0].toUpperCase() + effort.slice(1) }))],
    });
  }
  options.push({ id: "mode", name: "Permissions", category: "mode", current: choices.mode, values: MODES });
  return options;
}

export function sessionInfo(models: ModelInfo[], choices: Choices, sessionId: string | null, commands: SessionInfo["commands"]): SessionInfo {
  return { agent: "claude", session_id: sessionId, options: buildOptions(models, choices), auth_methods: [], commands, needs_sign_in: false };
}

export function isAllowedChoice(options: AgentOption[], optionId: string, value: string): boolean {
  return options.some((option) => option.id === optionId && option.values.some((entry) => entry.id === value));
}
