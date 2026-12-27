import type { AgentOption, OptionCategory, SessionInfo } from "./agent-types";
import { detectModelBrand, groupModelValues, type ModelBrand } from "../model-picker/model-brand";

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

export function chipParts(
  session: SessionInfo | null,
  agentName: string,
): { name: string; variant: string; agent: string; brand: ModelBrand } {
  const modelOption = firstOption(session, "model");
  const model = currentName(modelOption);
  const effort = firstOption(session, "thought_level");
  const effortName = effort && effort.current !== "default" ? currentName(effort) : "";
  if (!modelOption || !model) {
    return { name: agentName, variant: effortName, agent: "", brand: detectModelBrand(agentName) };
  }
  const activeGroup = groupModelValues(modelOption.values, modelOption.current, session?.agent).find((group) => group.selected);
  if (activeGroup && activeGroup.variants.length > 0) {
    return {
      name: activeGroup.name,
      variant: effortName || activeGroup.activeVariant,
      agent: agentName,
      brand: activeGroup.brand,
    };
  }
  return { name: model, variant: effortName, agent: agentName, brand: detectModelBrand(model, session?.agent) };
}

function categoryOrder(option: AgentOption): number {
  return option.category === "model" ? 0 : 1;
}

export function choicesToApply(session: SessionInfo, saved: Record<string, string>): OptionChoice[] {
  return [...session.options]
    .sort((first, second) => categoryOrder(first) - categoryOrder(second))
    .filter((option) => {
      if (option.category === "mode") return false;
      const value = saved[option.id];
      return value !== undefined && value !== option.current && option.values.some((item) => item.id === value);
    })
    .map((option) => ({ optionId: option.id, value: saved[option.id] }));
}

/** The next saved choice to apply. A newly set model can offer other settings, so ask again after each one. */
export function nextChoice(session: SessionInfo, saved: Record<string, string>, tried: Set<string>): OptionChoice | undefined {
  return choicesToApply(session, saved).find((choice) => !tried.has(choice.optionId));
}

export function resetChoices(session: SessionInfo | null): OptionChoice[] {
  if (!session) return [];
  return session.options
    .filter((option) => option.category !== "model" && option.category !== "mode" && option.values.length > 0 && option.current !== option.values[0].id)
    .map((option) => ({ optionId: option.id, value: option.values[0].id }));
}
