import type { AgentEvent, AgentReply, ReplyPart } from "./types";

export function emptyReply(id: string): AgentReply {
  return { role: "agent", id, parts: [], running: true };
}

function addText(parts: ReplyPart[], text: string, delta: boolean): ReplyPart[] {
  const last = parts[parts.length - 1];
  if (last?.type !== "text") return [...parts, { type: "text", text }];
  const joined = delta ? last.text + text : `${last.text}\n\n${text}`;
  return [...parts.slice(0, -1), { type: "text", text: joined }];
}

function finishStep(parts: ReplyPart[], id: string, output: string, isError: boolean): ReplyPart[] {
  return parts.map((part) =>
    part.type === "tool" && part.id === id ? { ...part, output, isError, finished: true } : part,
  );
}

function finishAll(parts: ReplyPart[]): ReplyPart[] {
  return parts.map((part) => (part.type === "tool" ? { ...part, finished: true } : part));
}

export function applyEvent(reply: AgentReply, event: AgentEvent): AgentReply {
  switch (event.kind) {
    case "text":
      return { ...reply, parts: addText(reply.parts, event.text, event.delta) };
    case "tool_use": {
      const step: ReplyPart = { type: "tool", id: event.id, name: event.name, input: event.input, output: "", isError: false, finished: false };
      return { ...reply, parts: [...reply.parts, step] };
    }
    case "tool_result":
      return { ...reply, parts: finishStep(reply.parts, event.id, event.text, event.is_error) };
    case "error":
      return { ...reply, parts: [...reply.parts, { type: "error", message: event.message }] };
    case "done":
      return { ...reply, parts: finishAll(reply.parts), running: false, seconds: event.seconds, steps: event.steps, stopped: event.stopped };
    case "started":
      return reply;
  }
}
