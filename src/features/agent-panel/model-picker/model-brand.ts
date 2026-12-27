import type { OptionValue } from "../model/agent-types";

export type ModelBrand = "gemini" | "claude" | "openai" | "openrouter" | "generic";

export interface ModelVariantItem {
  id: string;
  label: string;
  fullName: string;
  description?: string;
  selected: boolean;
}

export interface ModelGroup {
  key: string;
  name: string;
  brand: ModelBrand;
  selected: boolean;
  activeVariant: string;
  activeValueId: string;
  description?: string;
  variants: ModelVariantItem[];
}

const PARENTHETICAL_PATTERN = /^(.+?)\s*\(([^()]+)\)$/;

/**
 * Infers a provider mark from model display name first, falling back to agent ID.
 * Orchestrator meta-models intentionally stay unbranded to keep the list scannable.
 */
export function detectModelBrand(name: string, agentId?: string): ModelBrand {
  const lower = name.trim().toLowerCase();
  if (lower.startsWith("orchestrator")) return "generic";
  if (/\bgemini\b/.test(lower)) return "gemini";
  if (/\b(claude|opus|sonnet|haiku)\b/.test(lower)) return "claude";
  if (/\b(chatgpt|gpt|codex|openai|o[134](?:\b|-))/.test(lower)) return "openai";
  if (/\bopenrouter\b/.test(lower)) return "openrouter";

  const normalizedAgent = (agentId ?? "").trim().toLowerCase();
  if (normalizedAgent.includes("claude")) return "claude";
  if (normalizedAgent.includes("gemini")) return "gemini";
  if (normalizedAgent.includes("codex") || normalizedAgent.includes("chatgpt") || normalizedAgent.includes("openai")) return "openai";
  return "generic";
}

export function splitParentheticalVariant(label: string): { base: string; variant: string } | null {
  const match = label.trim().match(PARENTHETICAL_PATTERN);
  if (!match) return null;
  const base = match[1].trim();
  const variant = match[2].trim();
  if (!base || !variant) return null;
  return { base, variant };
}

function preferredFallbackVariant(variants: ModelVariantItem[]): ModelVariantItem {
  return variants.find((item) => item.label.toLowerCase() === "medium") ?? variants[0];
}

/**
 * Collapses sibling model options that share a "Family (Variant)" prefix (when 2+ exist)
 * into one family row with a variant submenu, while leaving standalone names untouched.
 */
export function groupModelValues(values: OptionValue[], currentId: string, agentId?: string): ModelGroup[] {
  const baseCounts = new Map<string, number>();
  for (const value of values) {
    const parsed = splitParentheticalVariant(value.name);
    if (!parsed) continue;
    const key = parsed.base.toLowerCase();
    baseCounts.set(key, (baseCounts.get(key) ?? 0) + 1);
  }

  const groups: ModelGroup[] = [];
  const groupedByKey = new Map<string, ModelGroup>();

  for (const value of values) {
    const parsed = splitParentheticalVariant(value.name);
    const normalizedBase = parsed?.base.toLowerCase() ?? "";
    const isMultiVariant = parsed !== null && (baseCounts.get(normalizedBase) ?? 0) >= 2;

    if (!isMultiVariant || !parsed) {
      groups.push({
        key: `model-${value.id}`,
        name: value.name,
        brand: detectModelBrand(value.name, agentId),
        selected: value.id === currentId,
        activeVariant: "",
        activeValueId: value.id,
        description: value.description,
        variants: [],
      });
      continue;
    }

    const variant: ModelVariantItem = {
      id: value.id,
      label: parsed.variant,
      fullName: value.name,
      description: value.description,
      selected: value.id === currentId,
    };

    const existing = groupedByKey.get(normalizedBase);
    if (existing) {
      existing.variants.push(variant);
      if (variant.selected) {
        existing.selected = true;
        existing.activeVariant = variant.label;
        existing.activeValueId = variant.id;
        if (variant.description) existing.description = variant.description;
      } else if (!existing.description && variant.description) {
        existing.description = variant.description;
      }
      continue;
    }

    const created: ModelGroup = {
      key: `group-${normalizedBase}`,
      name: parsed.base,
      brand: detectModelBrand(parsed.base, agentId),
      selected: variant.selected,
      activeVariant: variant.label,
      activeValueId: variant.id,
      description: variant.description,
      variants: [variant],
    };
    groupedByKey.set(normalizedBase, created);
    groups.push(created);
  }

  for (const group of groups) {
    if (group.variants.length > 0 && !group.selected) {
      const fallback = preferredFallbackVariant(group.variants);
      group.activeVariant = fallback.label;
      group.activeValueId = fallback.id;
    }
  }

  return groups;
}
