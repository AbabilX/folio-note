import { describe, expect, test } from "bun:test";
import { agentStatus, sessionInfo } from "../model/fixtures";
import { buildRows, moveInList, stepIndex } from "./picker-rows";

const agents = [
  agentStatus({}),
  agentStatus({ id: "gemini", name: "Gemini CLI", transport: "acp" }),
];

function rowsFor(query: string, change: Partial<Parameters<typeof buildRows>[0]> = {}) {
  return buildRows({ agents, agentId: "claude", session: sessionInfo(), query, ...change });
}

describe("buildRows", () => {
  test("lists the current agent's models, then other agents under an Agents header", () => {
    const rows = rowsFor("");
    expect(rows.map((row) => row.kind)).toEqual(["value", "value", "header", "agent"]);
    expect(rows[0]).toMatchObject({
      name: "Default (Opus)",
      brand: "claude",
      selected: true,
      variant: "High",
      editable: true,
      optionId: "model",
      valueId: "default",
    });
    expect(rows[1]).toMatchObject({ name: "Sonnet", brand: "claude", selected: false, variant: "", editable: false });
    expect(rows[2]).toMatchObject({ kind: "header", name: "Agents" });
    expect(rows[3]).toMatchObject({ kind: "agent", agentId: "gemini", name: "Gemini CLI", brand: "gemini", note: "" });
  });

  test("groups multi-variant parenthetical models into a single family row with submenu variants", () => {
    const session = sessionInfo({
      agent: "antigravity",
      options: [
        {
          id: "model",
          name: "Model",
          category: "model",
          current: "neon-high",
          values: [
            { id: "neon-high", name: "Gemini Neon (High)", description: "Best reasoning" },
            { id: "neon-med", name: "Gemini Neon (Medium)" },
            { id: "carbon-high", name: "Gemini Carbon (High)" },
            { id: "carbon-med", name: "Gemini Carbon (Medium)" },
          ],
        },
      ],
    });
    const rows = buildRows({
      agents: [agentStatus({ id: "antigravity", name: "Antigravity", transport: "acp" })],
      agentId: "antigravity",
      session,
      query: "",
    });
    expect(rows.map((row) => row.kind)).toEqual(["value", "value"]);
    expect(rows[0]).toMatchObject({
      name: "Gemini Neon",
      variant: "High",
      brand: "gemini",
      selected: true,
      editable: true,
      description: "Best reasoning",
    });
    expect(rows[1]).toMatchObject({
      name: "Gemini Carbon",
      variant: "Medium",
      brand: "gemini",
      selected: false,
      editable: true,
    });
  });

  test("while the session starts the models are a note", () => {
    const rows = rowsFor("", { session: null });
    expect(rows[0]).toMatchObject({ kind: "note", text: "Starting Claude Code…", working: true });
  });

  test("uninstalled, stopped, or signed-out current agent shows an accurate note", () => {
    const missing = buildRows({
      agents: [agentStatus({ found: false, ready: false }), agents[1]],
      agentId: "claude",
      session: null,
      query: "",
    });
    expect(missing[0]).toMatchObject({ kind: "note", text: "Not installed", working: false });

    const stopped = rowsFor("", { session: null, exited: "Process exited" });
    expect(stopped[0]).toMatchObject({ kind: "note", text: "Stopped" });

    const signedOut = rowsFor("", { session: sessionInfo({ needs_sign_in: true }) });
    expect(signedOut[0]).toMatchObject({ kind: "note", text: "Sign in required" });
  });

  test("a session without a model option still shows one row", () => {
    const session = sessionInfo({ options: [{ id: "effort", name: "Effort", category: "thought_level", current: "high", values: [{ id: "high", name: "High" }] }] });
    expect(rowsFor("", { session })[0]).toMatchObject({ kind: "value", name: "Claude Code", optionId: "", selected: true, editable: true });
    const modeOnly = sessionInfo({ options: [{ id: "mode", name: "Mode", category: "mode", current: "a", values: [{ id: "a", name: "A" }] }] });
    expect(rowsFor("", { session: modeOnly })[0]).toMatchObject({ kind: "value", name: "Claude Code", optionId: "", selected: true, editable: false });
  });

  test("other agents say when they need setup", () => {
    const rows = buildRows({ agents: [agents[0], agentStatus({ id: "gemini", name: "Gemini CLI", found: false, ready: false })], agentId: "claude", session: sessionInfo(), query: "" });
    expect(rows.at(-1)).toMatchObject({ kind: "agent", note: "Not installed" });
  });

  test("a search keeps matching models and agents", () => {
    expect(rowsFor("sonn").map((row) => row.kind)).toEqual(["value"]);
    expect(rowsFor("gemini").map((row) => row.kind)).toEqual(["header", "agent"]);
    expect(rowsFor("zzz")).toEqual([]);
  });
});

describe("stepIndex", () => {
  const rows = rowsFor("");

  test("skips headers and wraps", () => {
    expect(stepIndex(rows, -1, 1)).toBe(0);
    expect(stepIndex(rows, 0, 1)).toBe(1);
    expect(stepIndex(rows, 1, 1)).toBe(3);
    expect(stepIndex(rows, 3, 1)).toBe(0);
    expect(stepIndex(rows, 0, -1)).toBe(3);
    expect(stepIndex([], -1, 1)).toBe(-1);
  });
});

describe("moveInList", () => {
  test("wraps in both directions", () => {
    expect(moveInList(4, 3, 1)).toBe(0);
    expect(moveInList(4, 0, -1)).toBe(3);
  });
});
