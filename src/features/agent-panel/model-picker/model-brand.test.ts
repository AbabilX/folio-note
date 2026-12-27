import { describe, expect, test } from "bun:test";
import { detectModelBrand, groupModelValues, splitParentheticalVariant } from "./model-brand";

describe("detectModelBrand", () => {
  test("detects Gemini, Claude, OpenAI/Codex, and leaves Orchestrator generic", () => {
    expect(detectModelBrand("Gemini Neon")).toBe("gemini");
    expect(detectModelBrand("Claude Opus 4.6")).toBe("claude");
    expect(detectModelBrand("Default (Opus)")).toBe("claude");
    expect(detectModelBrand("Sonnet")).toBe("claude");
    expect(detectModelBrand("GPT-5 Codex")).toBe("openai");
    expect(detectModelBrand("o3-mini")).toBe("openai");
    expect(detectModelBrand("Orchestrator Gemini Neon High")).toBe("generic");
  });

  test("falls back to agent id when model name has no brand keyword", () => {
    expect(detectModelBrand("Default", "claude")).toBe("claude");
    expect(detectModelBrand("Auto", "gemini")).toBe("gemini");
    expect(detectModelBrand("Custom", "antigravity")).toBe("generic");
  });
});

describe("agents without a program", () => {
  test("OpenRouter and ChatGPT have a mark of their own", () => {
    expect(detectModelBrand("OpenRouter", "openrouter")).toBe("openrouter");
    expect(detectModelBrand("ChatGPT", "chatgpt")).toBe("openai");
    expect(detectModelBrand("Sol", "chatgpt")).toBe("openai");
    expect(detectModelBrand("DeepSeek V4", "openrouter")).toBe("generic");
  });
});

describe("splitParentheticalVariant", () => {
  test("splits trailing parenthetical variants and ignores plain names", () => {
    expect(splitParentheticalVariant("Gemini Neon (High)")).toEqual({ base: "Gemini Neon", variant: "High" });
    expect(splitParentheticalVariant("Orchestrator (Neon)")).toEqual({ base: "Orchestrator", variant: "Neon" });
    expect(splitParentheticalVariant("Sonnet")).toBeNull();
    expect(splitParentheticalVariant("(Only)")).toBeNull();
  });
});

describe("groupModelValues", () => {
  test("groups multi-variant families and preserves active or Medium fallback variant", () => {
    const groups = groupModelValues(
      [
        { id: "neon-high", name: "Gemini Neon (High)", description: "Deep reasoning" },
        { id: "neon-med", name: "Gemini Neon (Medium)" },
        { id: "neon-low", name: "Gemini Neon (Low)" },
        { id: "carbon-high", name: "Gemini Carbon (High)" },
        { id: "carbon-med", name: "Gemini Carbon (Medium)" },
        { id: "orch-neon", name: "Orchestrator (Neon)" },
        { id: "orch-carbon", name: "Orchestrator (Carbon)" },
      ],
      "neon-high",
      "antigravity",
    );

    expect(groups).toHaveLength(3);
    expect(groups[0]).toMatchObject({
      name: "Gemini Neon",
      brand: "gemini",
      selected: true,
      activeVariant: "High",
      activeValueId: "neon-high",
      description: "Deep reasoning",
    });
    expect(groups[0].variants.map((v) => v.label)).toEqual(["High", "Medium", "Low"]);
    expect(groups[1]).toMatchObject({
      name: "Gemini Carbon",
      brand: "gemini",
      selected: false,
      activeVariant: "Medium",
      activeValueId: "carbon-med",
    });
    expect(groups[2]).toMatchObject({
      name: "Orchestrator",
      brand: "generic",
      selected: false,
      activeVariant: "Neon",
      activeValueId: "orch-neon",
    });
  });

  test("keeps standalone parenthetical names ungrouped", () => {
    const groups = groupModelValues(
      [
        { id: "default", name: "Default (Opus)" },
        { id: "sonnet", name: "Sonnet" },
      ],
      "default",
      "claude",
    );

    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ name: "Default (Opus)", brand: "claude", selected: true, activeVariant: "", variants: [] });
    expect(groups[1]).toMatchObject({ name: "Sonnet", brand: "claude", selected: false, activeVariant: "", variants: [] });
  });
});
