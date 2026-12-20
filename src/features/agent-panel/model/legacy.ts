import type { ToolCard } from "./agent-types";
import type { AgentReply, ReplyPart, ThreadMessage } from "./types";

type Loose = Record<string, unknown>;

function parseInput(input: unknown): unknown {
  if (typeof input !== "string") return input;
  try {
    return JSON.parse(input);
  } catch {
    return input;
  }
}

function oldTool(part: Loose): ToolCard {
  const name = String(part.name ?? "tool");
  return {
    id: String(part.id),
    title: name.replace(/_/g, " "),
    kind: "other",
    status: part.isError ? "failed" : "completed",
    input: parseInput(part.input),
    output: String(part.output ?? ""),
    folio_tool: name,
  };
}

function renamedTool(tool: Loose): ToolCard {
  const { cairn_tool: oldName, ...rest } = tool;
  if (typeof oldName === "string" && rest.folio_tool === undefined) rest.folio_tool = oldName;
  return rest as unknown as ToolCard;
}

function normalizePart(part: Loose, index: number): ReplyPart {
  if (part.type === "text" && typeof part.itemId !== "string") return { type: "text", itemId: String(index), text: String(part.text ?? "") };
  if (part.type === "tool" && !part.tool) return { type: "tool", tool: oldTool(part) };
  if (part.type === "tool") return { ...part, tool: renamedTool(part.tool as Loose) } as unknown as ReplyPart;
  return part as unknown as ReplyPart;
}

function normalizeReply(reply: Loose): AgentReply {
  const parts = Array.isArray(reply.parts) ? (reply.parts as Loose[]).map(normalizePart) : [];
  const result: AgentReply = { role: "agent", id: String(reply.id), parts, running: false };
  if (reply.end) result.end = reply.end as AgentReply["end"];
  else if (typeof reply.seconds === "number") {
    result.end = { status: reply.stopped ? "cancelled" : "completed", seconds: reply.seconds, steps: Number(reply.steps ?? 0) };
  }
  if (reply.usage) result.usage = reply.usage as AgentReply["usage"];
  if (reply.checkpoint) result.checkpoint = reply.checkpoint as AgentReply["checkpoint"];
  return result;
}

export function normalizeMessages(messages: unknown): ThreadMessage[] {
  if (!Array.isArray(messages)) return [];
  return (messages as Loose[]).map((message) => (message.role === "agent" ? normalizeReply(message) : (message as unknown as ThreadMessage)));
}
