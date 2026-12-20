import { filterModels, type OpenRouterModel } from "./openrouter-view";

export type ModelCategory = "all" | "free" | "premium";

export const MODEL_CATEGORIES: { id: ModelCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "free", label: "Free" },
  { id: "premium", label: "Premium" },
];

export function isFreeModel(model: OpenRouterModel): boolean {
  return model.prompt_per_million === 0 && model.completion_per_million === 0;
}

function inCategory(model: OpenRouterModel, category: ModelCategory): boolean {
  if (category === "all") return true;
  return isFreeModel(model) === (category === "free");
}

export function modelsForCategory(models: OpenRouterModel[], query: string, category: ModelCategory, current: string, limit = 60): OpenRouterModel[] {
  const matches = filterModels(models, query, Infinity).filter((model) => inCategory(model, category));
  const chosen = matches.filter((model) => model.id === current);
  const others = matches.filter((model) => model.id !== current);
  return [...chosen, ...others].slice(0, limit);
}

export function categoryCounts(models: OpenRouterModel[], query: string): Record<ModelCategory, number> {
  const matches = filterModels(models, query, Infinity);
  const free = matches.filter(isFreeModel).length;
  return { all: matches.length, free, premium: matches.length - free };
}

export function defaultCategory(models: OpenRouterModel[], current: string): ModelCategory {
  const found = models.find((model) => model.id === current);
  if (!found) return "all";
  return isFreeModel(found) ? "free" : "premium";
}
