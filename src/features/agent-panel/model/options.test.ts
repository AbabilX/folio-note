import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import { chipParts, choicesToApply, currentName, firstOption, resetChoices } from "./options";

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
    expect(chipParts(sessionInfo(), "Claude Code", true)).toEqual({ name: "Default (Opus)", variant: "High" });
  });

  test("a default effort is not shown", () => {
    const session = sessionInfo();
    session.options[1].current = "default";
    expect(chipParts(session, "Claude Code", true).variant).toBe("");
  });

  test("shows Read only while writes are off", () => {
    expect(chipParts(sessionInfo(), "Claude Code", false).variant).toBe("Read only");
  });

  test("without a session or model it shows the agent name", () => {
    expect(chipParts(null, "Gemini CLI", true)).toEqual({ name: "Gemini CLI", variant: "" });
    expect(chipParts(sessionInfo({ options: [] }), "Gemini CLI", true).name).toBe("Gemini CLI");
  });
});

describe("choicesToApply", () => {
  test("re-applies saved choices that differ, model first", () => {
    expect(choicesToApply(sessionInfo(), { mode: "plan", model: "sonnet" })).toEqual([
      { optionId: "model", value: "sonnet" },
      { optionId: "mode", value: "plan" },
    ]);
  });

  test("skips values the agent no longer offers and ones already set", () => {
    expect(choicesToApply(sessionInfo(), { model: "gone", effort: "high", other: "x" })).toEqual([]);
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
