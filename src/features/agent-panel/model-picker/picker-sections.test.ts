import { describe, expect, test } from "bun:test";
import { agentStatus, sessionInfo } from "../model/fixtures";
import { buildRows, stepIndex } from "./picker-rows";
import { pickerSections } from "./picker-sections";

const agents = [
  agentStatus({ id: "openrouter", name: "OpenRouter", transport: "openrouter" }),
  agentStatus({ id: "gemini", name: "Antigravity", transport: "acp" }),
  agentStatus({ id: "chatgpt", name: "ChatGPT", transport: "chatgpt", ready: false }),
];

function sessionWith(count: number) {
  const values = Array.from({ length: count }, (_, index) => ({ id: `m${index}`, name: `Model ${index}` }));
  return sessionInfo({ agent: "openrouter", options: [{ id: "model", name: "Model", category: "model", current: "m0", values }] });
}

const rowsWith = (count: number) => buildRows({ agents, agentId: "openrouter", session: sessionWith(count), query: "" });

describe("pickerSections", () => {
  test("models scroll, the other agents are pinned with their own marks", () => {
    const { models, agents: pinned } = pickerSections(rowsWith(40));
    expect(models).toHaveLength(40);
    expect(models.every(({ row }) => row.kind === "value")).toBe(true);
    expect(pinned.map(({ row }) => (row.kind === "agent" ? `${row.name} ${row.brand}` : row.kind))).toEqual(["Antigravity gemini", "ChatGPT openai"]);
  });

  test("the current agent is not in the pinned part", () => {
    const { agents: pinned } = pickerSections(rowsWith(1));
    expect(pinned.some(({ row }) => row.kind === "agent" && row.agentId === "openrouter")).toBe(false);
  });

  test("arrow keys walk the models and then the agents, as they are seen", () => {
    const rows = rowsWith(3);
    const { models, agents: pinned } = pickerSections(rows);
    const seen = [...models, ...pinned].map(({ index }) => index);
    const walked = [stepIndex(rows, -1, 1)];
    while (walked.length < seen.length) walked.push(stepIndex(rows, walked[walked.length - 1], 1));
    expect(walked).toEqual(seen);
    expect(stepIndex(rows, seen[seen.length - 1], 1)).toBe(seen[0]);
  });

  test("a note stands in the model part while the agent starts, and one agent alone has no pinned part", () => {
    const starting = pickerSections(buildRows({ agents, agentId: "openrouter", session: null, query: "" }));
    expect(starting.models.map(({ row }) => row.kind)).toEqual(["note"]);
    expect(starting.agents).toHaveLength(2);
    const alone = pickerSections(buildRows({ agents: [agents[0]], agentId: "openrouter", session: sessionWith(2), query: "" }));
    expect(alone.agents).toEqual([]);
  });
});
