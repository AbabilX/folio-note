import { describe, expect, test } from "bun:test";
import { categoryCounts, defaultCategory, isFreeModel, modelsForCategory } from "./model-categories";
import type { OpenRouterModel } from "./openrouter-view";

function model(id: string, prompt: number | null, completion: number | null): OpenRouterModel {
  return { id, name: id.toUpperCase(), context_length: null, images: false, prompt_per_million: prompt, completion_per_million: completion };
}

const paid = model("openai/gpt-5", 1.25, 10);
const paidSonnet = model("anthropic/claude-sonnet-4.5", 3, 15);
const free = model("meta/llama:free", 0, 0);
const freeGemma = model("google/gemma:free", 0, 0);
const halfFree = model("odd/half", 0, 2);
const unknown = model("odd/unknown", null, null);
const all = [paid, free, paidSonnet, halfFree, freeGemma, unknown];

describe("isFreeModel", () => {
  test("free only when both prices are zero", () => {
    expect(isFreeModel(free)).toBe(true);
    expect(isFreeModel(paid)).toBe(false);
    expect(isFreeModel(halfFree)).toBe(false);
  });
  test("a model with no known price counts as premium", () => {
    expect(isFreeModel(unknown)).toBe(false);
  });
});

describe("modelsForCategory", () => {
  test("all keeps every model", () => {
    expect(modelsForCategory(all, "", "all", "").length).toBe(6);
  });
  test("free and premium split the list", () => {
    expect(modelsForCategory(all, "", "free", "").map((item) => item.id)).toEqual(["meta/llama:free", "google/gemma:free"]);
    expect(modelsForCategory(all, "", "premium", "").map((item) => item.id)).toEqual(["openai/gpt-5", "anthropic/claude-sonnet-4.5", "odd/half", "odd/unknown"]);
  });
  test("search works inside the chosen tab", () => {
    expect(modelsForCategory(all, "gemma", "free", "").map((item) => item.id)).toEqual(["google/gemma:free"]);
    expect(modelsForCategory(all, "gemma", "premium", "")).toEqual([]);
  });
  test("the current model comes first when it is in the tab", () => {
    expect(modelsForCategory(all, "", "premium", "anthropic/claude-sonnet-4.5")[0].id).toBe("anthropic/claude-sonnet-4.5");
    expect(modelsForCategory(all, "", "free", "anthropic/claude-sonnet-4.5").length).toBe(2);
  });
  test("the list is limited", () => {
    const many = Array.from({ length: 100 }, (_, index) => model(`m/${index}`, 1, 1));
    expect(modelsForCategory(many, "", "premium", "m/99", 50).length).toBe(50);
    expect(modelsForCategory(many, "", "premium", "m/99", 50)[0].id).toBe("m/99");
  });
});

describe("categoryCounts", () => {
  test("counts every tab", () => {
    expect(categoryCounts(all, "")).toEqual({ all: 6, free: 2, premium: 4 });
  });
  test("counts follow the search words, not the display limit", () => {
    expect(categoryCounts(all, "odd")).toEqual({ all: 2, free: 0, premium: 2 });
    const many = Array.from({ length: 100 }, (_, index) => model(`m/${index}`, 1, 1));
    expect(categoryCounts(many, "").premium).toBe(100);
  });
});

describe("defaultCategory", () => {
  test("opens on the tab that holds the current model", () => {
    expect(defaultCategory(all, "meta/llama:free")).toBe("free");
    expect(defaultCategory(all, "openai/gpt-5")).toBe("premium");
  });
  test("opens on all when there is no known current model", () => {
    expect(defaultCategory(all, "")).toBe("all");
    expect(defaultCategory(all, "gone/model")).toBe("all");
  });
});
