import { describe, expect, test } from "bun:test";
import { filterModels, keyCheckText, maskedKey, priceText, type OpenRouterModel } from "./openrouter-view";

const models: OpenRouterModel[] = [
  { id: "anthropic/claude-sonnet-4.5", name: "Anthropic: Claude Sonnet 4.5", context_length: 1000000, images: true, prompt_per_million: 3, completion_per_million: 15 },
  { id: "openai/gpt-5", name: "OpenAI: GPT-5", context_length: 400000, images: true, prompt_per_million: 1.25, completion_per_million: 10 },
  { id: "meta/llama-free", name: "Llama (free)", context_length: null, images: false, prompt_per_million: 0, completion_per_million: 0 },
];

describe("maskedKey", () => {
  test("shows only the last four characters", () => {
    expect(maskedKey({ set: true, last4: "wxyz", model: "" })).toBe("••••wxyz");
  });
  test("says nothing is saved when there is no key", () => {
    expect(maskedKey({ set: false, last4: "", model: "" })).toBe("No key saved");
  });
});

describe("filterModels", () => {
  test("matches the name or id, ignoring case and extra words", () => {
    expect(filterModels(models, "gpt").map((model) => model.id)).toEqual(["openai/gpt-5"]);
    expect(filterModels(models, "ANTHROPIC sonnet").map((model) => model.id)).toEqual(["anthropic/claude-sonnet-4.5"]);
    expect(filterModels(models, "").length).toBe(3);
  });
  test("keeps the list short", () => {
    const many = Array.from({ length: 300 }, (_, index) => ({ ...models[1], id: `m/${index}` }));
    expect(filterModels(many, "", 50).length).toBe(50);
  });
});

describe("priceText", () => {
  test("prices per million tokens, and free models say free", () => {
    expect(priceText(models[0])).toBe("$3 in · $15 out per 1M tokens");
    expect(priceText(models[2])).toBe("Free");
    expect(priceText({ ...models[0], prompt_per_million: null, completion_per_million: null })).toBe("");
  });
});

describe("keyCheckText", () => {
  test("reports the credit left when OpenRouter knows it", () => {
    expect(keyCheckText({ limit_remaining: 4.5, usage: 0.5, free_tier: false })).toBe("Key works · $4.50 credit left");
    expect(keyCheckText({ limit_remaining: null, usage: 2, free_tier: false })).toBe("Key works");
    expect(keyCheckText({ limit_remaining: null, usage: 0, free_tier: true })).toBe("Key works · free tier");
  });
});
