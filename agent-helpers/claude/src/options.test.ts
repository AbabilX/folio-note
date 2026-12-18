import { describe, expect, test } from "bun:test";
import type { ModelInfo } from "@anthropic-ai/claude-agent-sdk";
import { buildOptions, effortsOf, isAllowedChoice, sessionInfo } from "./options";

const models = [
  { value: "default", displayName: "Default", description: "Opus", supportedEffortLevels: ["low", "high"] },
  { value: "haiku", displayName: "Haiku", description: "Fast" },
] as ModelInfo[];

describe("options", () => {
  test("model and effort come from Claude's own lists", () => {
    const options = buildOptions(models, { model: "default", effort: "high" });
    expect(options.map((option) => option.id)).toEqual(["model", "thought_level"]);
    expect(options[0].values.map((value) => value.id)).toEqual(["default", "haiku"]);
    expect(options[1].current).toBe("high");
    expect(options[1].values[0].id).toBe("default");
  });

  test("a model without efforts has no effort option", () => {
    const options = buildOptions(models, { model: "haiku", effort: "high" });
    expect(options.map((option) => option.id)).toEqual(["model"]);
    expect(effortsOf(models, "haiku")).toEqual([]);
  });

  test("permissions are not an option: the session carries the access mode instead", () => {
    const options = buildOptions(models, { model: "default", effort: "" });
    expect(isAllowedChoice(options, "model", "haiku")).toBe(true);
    expect(isAllowedChoice(options, "mode", "bypassPermissions")).toBe(false);
    expect(isAllowedChoice(options, "speed", "x")).toBe(false);
    expect(sessionInfo(models, { model: "default", effort: "" }, null, [], "plan").access_mode).toBe("plan");
  });
});
