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
  test("lists the current agent's models from its session, then other agents", () => {
    const rows = rowsFor("");
    expect(rows.map((row) => row.kind)).toEqual(["header", "value", "value", "header", "agent"]);
    expect(rows[1]).toMatchObject({ name: "Default (Opus)", selected: true, variant: "High", editable: true, optionId: "model", valueId: "default" });
    expect(rows[2]).toMatchObject({ name: "Sonnet", selected: false, variant: "", editable: false });
    expect(rows[4]).toMatchObject({ kind: "agent", agentId: "gemini", name: "Use Gemini CLI", note: "" });
  });

  test("while the session starts the models are a note", () => {
    const rows = rowsFor("", { session: null });
    expect(rows[1]).toMatchObject({ kind: "note", text: "Starting Claude Code…" });
  });

  test("uninstalled, stopped, or signed-out current agent shows an accurate note", () => {
    const missing = buildRows({
      agents: [agentStatus({ found: false, ready: false }), agents[1]],
      agentId: "claude",
      session: null,
      query: "",
    });
    expect(missing[1]).toMatchObject({ kind: "note", text: "Not installed" });

    const stopped = rowsFor("", { session: null, exited: "Process exited" });
    expect(stopped[1]).toMatchObject({ kind: "note", text: "Stopped" });

    const signedOut = rowsFor("", { session: sessionInfo({ needs_sign_in: true }) });
    expect(signedOut[1]).toMatchObject({ kind: "note", text: "Sign in required" });
  });

  test("a session without a model option still shows one row", () => {
    const session = sessionInfo({ options: [{ id: "effort", name: "Effort", category: "thought_level", current: "high", values: [{ id: "high", name: "High" }] }] });
    expect(rowsFor("", { session })[1]).toMatchObject({ kind: "value", name: "Claude Code", optionId: "", selected: true, editable: true });
    const modeOnly = sessionInfo({ options: [{ id: "mode", name: "Mode", category: "mode", current: "a", values: [{ id: "a", name: "A" }] }] });
    expect(rowsFor("", { session: modeOnly })[1]).toMatchObject({ kind: "value", name: "Claude Code", optionId: "", selected: true, editable: false });
  });

  test("other agents say when they need setup", () => {
    const rows = buildRows({ agents: [agents[0], agentStatus({ id: "gemini", name: "Gemini CLI", found: false, ready: false })], agentId: "claude", session: sessionInfo(), query: "" });
    expect(rows.at(-1)).toMatchObject({ kind: "agent", note: "Not installed" });
  });

  test("a search keeps matching models and agents", () => {
    expect(rowsFor("sonn").map((row) => row.kind)).toEqual(["header", "value"]);
    expect(rowsFor("gemini").map((row) => row.kind)).toEqual(["header", "agent"]);
    expect(rowsFor("zzz")).toEqual([]);
  });
});

describe("stepIndex", () => {
  const rows = rowsFor("");

  test("skips headers and wraps", () => {
    expect(stepIndex(rows, -1, 1)).toBe(1);
    expect(stepIndex(rows, 1, 1)).toBe(2);
    expect(stepIndex(rows, 2, 1)).toBe(4);
    expect(stepIndex(rows, 4, 1)).toBe(1);
    expect(stepIndex(rows, 1, -1)).toBe(4);
    expect(stepIndex([], -1, 1)).toBe(-1);
  });
});

describe("moveInList", () => {
  test("wraps in both directions", () => {
    expect(moveInList(4, 3, 1)).toBe(0);
    expect(moveInList(4, 0, -1)).toBe(3);
  });
});
