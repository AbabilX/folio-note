import { describe, expect, test } from "bun:test";
import type { ModelInfo } from "@anthropic-ai/claude-agent-sdk";
import { buildOptions, effortsOf, isAllowedChoice } from "./options";

const models = [
  { value: "default", displayName: "Default", description: "Opus", supportedEffortLevels: ["low", "high"] },
  { value: "haiku", displayName: "Haiku", description: "Fast" },
] as ModelInfo[];

describe("options", () => {
  test("model, effort and mode come from Claude's own lists", () => {
    const options = buildOptions(models, { model: "default", effort: "high", mode: "default" });
    expect(options.map((option) => option.id)).toEqual(["model", "thought_level", "mode"]);
    expect(options[0].values.map((value) => value.id)).toEqual(["default", "haiku"]);
    expect(options[1].current).toBe("high");
    expect(options[1].values[0].id).toBe("default");
  });

  test("a model without efforts has no effort option", () => {
    const options = buildOptions(models, { model: "haiku", effort: "high", mode: "plan" });
    expect(options.map((option) => option.id)).toEqual(["model", "mode"]);
    expect(effortsOf(models, "haiku")).toEqual([]);
  });

  test("only offered choices are allowed and bypass is never offered", () => {
    const options = buildOptions(models, { model: "default", effort: "", mode: "default" });
    expect(isAllowedChoice(options, "model", "haiku")).toBe(true);
    expect(isAllowedChoice(options, "mode", "bypassPermissions")).toBe(false);
    expect(isAllowedChoice(options, "speed", "x")).toBe(false);
  });
});
