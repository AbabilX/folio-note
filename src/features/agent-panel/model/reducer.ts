import type { AgentEvent, ToolCard, TurnEnd } from "./agent-types";
import { COMPACTED_TEXT } from "./slash-commands";
import type { AgentReply, ReplyPart } from "./types";

export function emptyReply(id: string): AgentReply {
  return { role: "agent", id, parts: [], running: true };
}

function addDelta(parts: ReplyPart[], type: "text" | "thought", itemId: string, text: string): ReplyPart[] {
  const index = parts.findIndex((part) => part.type === type && part.itemId === itemId);
  if (index === -1) return [...parts, { type, itemId, text }];
  return parts.map((part, at) => (at === index && part.type === type ? { ...part, text: part.text + text } : part));
}

function upsertTool(parts: ReplyPart[], tool: ToolCard): ReplyPart[] {
  const index = parts.findIndex((part) => part.type === "tool" && part.tool.id === tool.id);
  if (index === -1) return [...parts, { type: "tool", tool }];
  return parts.map((part, at) => {
    if (at !== index || part.type !== "tool") return part;
    return { type: "tool", tool: { ...part.tool, ...tool, input: tool.input ?? part.tool.input } };
  });
}

function replacePlan(parts: ReplyPart[], plan: ReplyPart): ReplyPart[] {
  const index = parts.findIndex((part) => part.type === "plan");
  if (index === -1) return [...parts, plan];
  return parts.map((part, at) => (at === index ? plan : part));
}

function settlePart(part: ReplyPart, cancelled: boolean): ReplyPart {
  if (part.type === "permission" && part.answer === "") return { ...part, answer: "withdrawn" };
  if (part.type !== "tool") return part;
  if (part.tool.status !== "running" && part.tool.status !== "pending") return part;
  return { type: "tool", tool: { ...part.tool, status: cancelled ? "declined" : "failed" } };
}

function endReply(reply: AgentReply, end: TurnEnd): AgentReply {
  const parts = reply.parts.map((part) => settlePart(part, end.status === "cancelled"));
  const hasCard = parts.some((part) => part.type === "setup" && part.issue.action && part.issue.message === end.message);
  const failed = end.status === "failed" && end.message && !hasCard;
  const finalParts: ReplyPart[] = failed ? [...parts, { type: "error", message: end.message ?? "" }] : parts;
  return { ...reply, parts: finalParts, running: false, end, endedAt: Date.now() };
}

export function applyEvent(reply: AgentReply, event: AgentEvent): AgentReply {
  const parts = reply.parts;
  switch (event.type) {
    case "message_delta":
      return { ...reply, parts: addDelta(parts, "text", event.item_id, event.text) };
    case "thought_delta":
      return { ...reply, parts: addDelta(parts, "thought", event.item_id, event.text) };
    case "tool":
      return { ...reply, parts: upsertTool(parts, event.tool) };
    case "plan":
      return { ...reply, parts: replacePlan(parts, { type: "plan", steps: event.steps }) };
    case "usage":
      return { ...reply, usage: { ...reply.usage, ...event.usage } };
    case "permission_requested":
      return { ...reply, parts: [...parts, { type: "permission", request: event.request, answer: "" }] };
    case "permission_auto_denied":
      return { ...reply, parts: [...parts, { type: "blocked", tool: event.tool, reason: event.reason }] };
    case "notice":
      return { ...reply, parts: [...parts, { type: "notice", text: event.text }] };
    case "compacted":
      return { ...reply, parts: [...parts, { type: "compacted", text: COMPACTED_TEXT }] };
    case "setup_needed":
      return { ...reply, parts: [...parts, { type: "setup", issue: event.issue }] };
    case "turn_ended":
      return endReply(reply, event.end);
    case "exited":
      if (!reply.running) return reply;
      return endReply(reply, { status: "failed", message: event.reason ?? "The agent stopped.", seconds: 0, steps: 0 });
    default:
      return reply;
  }
}

export function markCheckpoint(reply: AgentReply, sessionId: string, id: string): AgentReply {
  return { ...reply, checkpoint: { session_id: sessionId, id } };
}

export function answerPermission(reply: AgentReply, requestId: string, optionId: string): AgentReply {
  const parts = reply.parts.map((part) =>
    part.type === "permission" && part.request.request_id === requestId ? { ...part, answer: optionId } : part,
  );
  return { ...reply, parts };
}
