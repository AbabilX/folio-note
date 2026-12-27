import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import { chipParts, choicesToApply, currentName, firstOption, nextChoice, resetChoices } from "./options";

describe("firstOption and currentName", () => {
  test("finds an option by category and names its current value", () => {
    const model = firstOption(sessionInfo(), "model");
    expect(model?.id).toBe("model");
    expect(currentName(model)).toBe("Default (Opus)");
    expect(firstOption(sessionInfo({ options: [] }), "model")).toBeUndefined();
    expect(currentName(undefined)).toBe("");
  });
});

describe("chipParts", () => {
  test("shows the agent's model name and its effort", () => {
    expect(chipParts(sessionInfo(), "Claude Code")).toEqual({ name: "Default (Opus)", variant: "High", agent: "Claude Code", brand: "claude" });
  });

  test("splits multi-variant parenthetical model names into family and variant", () => {
    const session = sessionInfo({
      agent: "antigravity",
      options: [
        {
          id: "model",
          name: "Model",
          category: "model",
          current: "neon-high",
          values: [
            { id: "neon-high", name: "Gemini Neon (High)" },
            { id: "neon-med", name: "Gemini Neon (Medium)" },
          ],
        },
      ],
    });
    expect(chipParts(session, "Antigravity")).toEqual({
      name: "Gemini Neon",
      variant: "High",
      agent: "Antigravity",
      brand: "gemini",
    });
  });

  test("a default effort is not shown", () => {
    const session = sessionInfo();
    session.options[1].current = "default";
    expect(chipParts(session, "Claude Code").variant).toBe("");
  });

  test("without a session or model it shows the agent name", () => {
    expect(chipParts(null, "Antigravity")).toEqual({ name: "Antigravity", variant: "", agent: "", brand: "generic" });
    expect(chipParts(sessionInfo({ options: [] }), "Antigravity")).toEqual({ name: "Antigravity", variant: "", agent: "", brand: "generic" });
  });
});

describe("choicesToApply", () => {
  test("re-applies saved choices that differ, model first", () => {
    expect(choicesToApply(sessionInfo(), { effort: "default", model: "sonnet" })).toEqual([
      { optionId: "model", value: "sonnet" },
      { optionId: "effort", value: "default" },
    ]);
  });

  test("never re-applies the agent's own mode: the access picker owns it", () => {
    expect(choicesToApply(sessionInfo(), { mode: "plan" })).toEqual([]);
  });

  test("skips values the agent no longer offers and ones already set", () => {
    expect(choicesToApply(sessionInfo(), { model: "gone", effort: "high", other: "x" })).toEqual([]);
  });
});

describe("nextChoice", () => {
  test("a level only the saved model offers is applied after that model", () => {
    const saved = { model: "sonnet", effort: "max" };
    const start = sessionInfo();
    expect(nextChoice(start, saved, new Set())).toEqual({ optionId: "model", value: "sonnet" });
    const switched = sessionInfo();
    switched.options[0].current = "sonnet";
    switched.options[1].values.push({ id: "max", name: "Max" });
    expect(nextChoice(switched, saved, new Set(["model"]))).toEqual({ optionId: "effort", value: "max" });
    expect(nextChoice(switched, saved, new Set(["model", "effort"]))).toBeUndefined();
  });
});

describe("resetChoices", () => {
  test("resets non-model options that differ from their first value", () => {
    expect(resetChoices(sessionInfo())).toEqual([{ optionId: "effort", value: "default" }]);
  });

  test("returns nothing when session is missing or already at defaults", () => {
    expect(resetChoices(null)).toEqual([]);
    const session = sessionInfo();
    session.options[1].current = "default";
    expect(resetChoices(session)).toEqual([]);
  });
});
