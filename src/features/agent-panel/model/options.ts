import type { AgentOption, OptionCategory, SessionInfo } from "./agent-types";

export interface OptionChoice {
  optionId: string;
  value: string;
}

export function firstOption(session: SessionInfo | null, category: OptionCategory): AgentOption | undefined {
  return session?.options.find((option) => option.category === category);
}

export function currentName(option: AgentOption | undefined): string {
  return option?.values.find((value) => value.id === option.current)?.name ?? "";
}

export function chipParts(session: SessionInfo | null, agentName: string, allowWrites: boolean): { name: string; variant: string } {
  const name = currentName(firstOption(session, "model")) || agentName;
  const effort = firstOption(session, "thought_level");
  const effortName = effort && effort.current !== "default" ? currentName(effort) : "";
  return { name, variant: allowWrites ? effortName : "Read only" };
}

function categoryOrder(option: AgentOption): number {
  return option.category === "model" ? 0 : 1;
}

export function choicesToApply(session: SessionInfo, saved: Record<string, string>): OptionChoice[] {
  return [...session.options]
    .sort((first, second) => categoryOrder(first) - categoryOrder(second))
    .filter((option) => {
      const value = saved[option.id];
      return value !== undefined && value !== option.current && option.values.some((item) => item.id === value);
    })
    .map((option) => ({ optionId: option.id, value: saved[option.id] }));
}

export function resetChoices(session: SessionInfo | null): OptionChoice[] {
  if (!session) return [];
  return session.options
    .filter((option) => option.category !== "model" && option.values.length > 0 && option.current !== option.values[0].id)
    .map((option) => ({ optionId: option.id, value: option.values[0].id }));
}
