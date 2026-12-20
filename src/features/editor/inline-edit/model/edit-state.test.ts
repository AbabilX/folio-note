import { describe, expect, test } from "bun:test";
import type { AgentEvent } from "../../../agent-panel/model/agent-types";
import { needsSetup, reduceEdit, type EditPhase } from "./edit-state";

const running: EditPhase = { kind: "running", instruction: "Shorter", text: "" };
const ended = (status: "completed" | "cancelled" | "failed" | "refused" | "max_tokens", message?: string): AgentEvent => ({
  type: "turn_ended",
  end: { status, message, seconds: 1, steps: 0 },
});

describe("reduceEdit", () => {
  test("collects streamed text while running", () => {
    let phase = reduceEdit(running, { type: "message_delta", item_id: "a", text: "<replacement>Hi" });
    phase = reduceEdit(phase, { type: "message_delta", item_id: "a", text: " there</replacement>" });
    expect(phase).toEqual({ kind: "running", instruction: "Shorter", text: "<replacement>Hi there</replacement>" });
  });

  test("becomes ready with the cleaned replacement when the turn completes", () => {
    const phase = reduceEdit({ ...running, text: "<replacement>\nNew text\n</replacement>" }, ended("completed"));
    expect(phase).toEqual({ kind: "ready", instruction: "Shorter", replacement: "New text" });
  });

  test("fails when the agent sends back nothing", () => {
    const phase = reduceEdit(running, ended("completed"));
    expect(phase.kind).toBe("failed");
  });

  test("goes back to asking when the user cancels", () => {
    expect(reduceEdit({ ...running, text: "partial" }, ended("cancelled"))).toEqual({ kind: "asking" });
  });

  test("shows the agent's message when the turn fails", () => {
    expect(reduceEdit(running, ended("failed", "Rate limited"))).toEqual({
      kind: "failed",
      instruction: "Shorter",
      message: "Rate limited",
      setup: false,
    });
  });

  test("gives a default message when a failure has none", () => {
    const phase = reduceEdit(running, ended("refused"));
    expect(phase.kind === "failed" && phase.message.length > 0).toBe(true);
  });

  test("fails with setup when the agent needs sign in", () => {
    const phase = reduceEdit(running, { type: "setup_needed", issue: { kind: "sign_in", message: "Sign in first" } });
    expect(phase).toEqual({ kind: "failed", instruction: "Shorter", message: "Sign in first", setup: true });
  });

  test("fails when the agent process exits", () => {
    const phase = reduceEdit(running, { type: "exited", reason: null });
    expect(phase.kind).toBe("failed");
  });

  test("ignores events when not running", () => {
    const ready: EditPhase = { kind: "ready", instruction: "x", replacement: "y" };
    expect(reduceEdit(ready, { type: "message_delta", item_id: "a", text: "late" })).toBe(ready);
    expect(reduceEdit({ kind: "asking" }, ended("completed"))).toEqual({ kind: "asking" });
  });

  test("ignores thoughts and tool steps", () => {
    expect(reduceEdit(running, { type: "thought_delta", item_id: "t", text: "hmm" })).toBe(running);
  });
});

describe("needsSetup", () => {
  const agent = { id: "claude", ready: true, signed_in: true };

  test("is false for a ready, signed-in agent", () => {
    expect(needsSetup([agent], "claude")).toBe(false);
  });

  test("is true when the agent is missing, not ready or signed out", () => {
    expect(needsSetup([], "claude")).toBe(true);
    expect(needsSetup([{ ...agent, ready: false }], "claude")).toBe(true);
    expect(needsSetup([{ ...agent, signed_in: false }], "claude")).toBe(true);
  });

  test("treats an unknown sign-in state as fine", () => {
    expect(needsSetup([{ ...agent, signed_in: null }], "claude")).toBe(false);
  });
});
