export interface OpenRouterStatus {
  set: boolean;
  last4: string;
  model: string;
}

export interface OpenRouterModel {
  id: string;
  name: string;
  context_length: number | null;
  images: boolean;
  prompt_per_million: number | null;
  completion_per_million: number | null;
}

export interface KeyCheck {
  limit_remaining: number | null;
  usage: number | null;
  free_tier: boolean;
}

export function maskedKey(status: OpenRouterStatus): string {
  if (!status.set) return "No key saved";
  return `••••${status.last4}`;
}

export function filterModels(models: OpenRouterModel[], query: string, limit = 60): OpenRouterModel[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = models.filter((model) => {
    const text = `${model.name} ${model.id}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return matches.slice(0, limit);
}

function dollars(value: number): string {
  return `$${Number(value.toFixed(2))}`;
}

export function priceText(model: OpenRouterModel): string {
  const input = model.prompt_per_million;
  const output = model.completion_per_million;
  if (input === null || output === null) return "";
  if (input === 0 && output === 0) return "Free";
  return `${dollars(input)} in · ${dollars(output)} out per 1M tokens`;
}

export function keyCheckText(check: KeyCheck): string {
  if (typeof check.limit_remaining === "number") return `Key works · $${check.limit_remaining.toFixed(2)} credit left`;
  if (check.free_tier) return "Key works · free tier";
  return "Key works";
}
