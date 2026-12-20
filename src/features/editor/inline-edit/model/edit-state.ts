import type { AgentEvent, AgentStatus } from "../../../agent-panel/model/agent-types";
import { cleanReply } from "./clean-reply";

export type EditPhase =
  | { kind: "asking" }
  | { kind: "running"; instruction: string; text: string }
  | { kind: "ready"; instruction: string; replacement: string }
  | { kind: "failed"; instruction: string; message: string; setup: boolean };

const EMPTY_REPLY = "The agent sent back no text. Try again or reword the request.";
const DEFAULT_FAILURE = "The agent could not make this edit.";

function failed(instruction: string, message: string, setup = false): EditPhase {
  return { kind: "failed", instruction, message, setup };
}

function finish(phase: Extract<EditPhase, { kind: "running" }>, event: Extract<AgentEvent, { type: "turn_ended" }>, fenced: boolean): EditPhase {
  const { status, message } = event.end;
  if (status === "cancelled") return { kind: "asking" };
  if (status === "failed" || status === "refused") return failed(phase.instruction, message || DEFAULT_FAILURE);
  const replacement = cleanReply(phase.text, { selectionIsFenced: fenced });
  if (!replacement) return failed(phase.instruction, EMPTY_REPLY);
  return { kind: "ready", instruction: phase.instruction, replacement };
}

export function reduceEdit(phase: EditPhase, event: AgentEvent, selectionIsFenced = false): EditPhase {
  if (phase.kind !== "running") return phase;
  if (event.type === "message_delta") return { ...phase, text: phase.text + event.text };
  if (event.type === "turn_ended") return finish(phase, event, selectionIsFenced);
  if (event.type === "setup_needed") return failed(phase.instruction, event.issue.message, true);
  if (event.type === "exited") return failed(phase.instruction, event.reason || "The agent stopped.");
  return phase;
}

export function needsSetup(agents: Pick<AgentStatus, "id" | "ready" | "signed_in">[], agentId: string): boolean {
  const status = agents.find((agent) => agent.id === agentId);
  return !status || !status.ready || status.signed_in === false;
}
