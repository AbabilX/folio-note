import { describe, expect, test } from "bun:test";
import { AGENT_OPTIONS, agentOption, chipLabel, modelFor } from "./agents";

describe("agent options", () => {
  test("every supported agent has a recommended default model first", () => {
    for (const agent of AGENT_OPTIONS.filter((item) => item.supported)) {
      expect(agent.models[0].id).toBe("default");
      expect(agent.models.every((model) => model.note.length > 0)).toBe(true);
    }
  });

  test("only Claude Code offers effort", () => {
    expect(AGENT_OPTIONS.filter((agent) => agent.effort).map((agent) => agent.id)).toEqual(["claude"]);
  });

  test("model ids are the default or a CLI alias, never a version", () => {
    for (const agent of AGENT_OPTIONS) {
      for (const model of agent.models) expect(model.id).toMatch(/^(default|opus|sonnet|haiku)$/);
    }
  });

  test("unsupported agents say why", () => {
    for (const agent of AGENT_OPTIONS.filter((item) => !item.supported)) expect(agent.note).toBeTruthy();
  });

  test("chip names the agent and the model", () => {
    expect(chipLabel("claude", "sonnet")).toBe("Claude Code · Sonnet");
    expect(chipLabel("gemini", "default")).toBe("Gemini CLI · Default");
  });

  test("an unknown saved model falls back to default", () => {
    expect(modelFor("claude", { claude: "gpt-9" })).toBe("default");
    expect(modelFor("gemini", { gemini: "gemini-2.5-pro" })).toBe("default");
    expect(modelFor("claude", { claude: "opus" })).toBe("opus");
    expect(agentOption("nope").id).toBe("claude");
  });
});
