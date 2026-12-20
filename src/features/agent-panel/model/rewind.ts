import type { AgentStatus, Rewind } from "./agent-types";
import { isNotesWriteDone } from "./steps";
import type { ThreadMessage, UserMessage } from "./types";

export interface RewindPlan {
  kept: ThreadMessage[];
  rewind: Rewind;
  replay: boolean;
}

export interface RewindAgent {
  transport: AgentStatus["transport"];
  sameAgent: boolean;
}

const TRANSCRIPT_CHARS = 40_000;
const MESSAGE_CHARS = 4_000;

export function truncateBefore(messages: ThreadMessage[], userId: string): ThreadMessage[] | null {
  const index = messages.findIndex((message) => message.id === userId);
  if (index === -1 || messages[index].role !== "user") return null;
  return messages.slice(0, index);
}

export function rewindPlan(messages: ThreadMessage[], userId: string, agent: RewindAgent): RewindPlan | null {
  const kept = truncateBefore(messages, userId);
  if (!kept) return null;
  if (!kept.some((message) => message.role === "user")) return { kept, rewind: { type: "fresh" }, replay: false };
  const lastReply = [...kept].reverse().find((message) => message.role === "agent");
  const checkpoint = lastReply?.role === "agent" ? lastReply.checkpoint : undefined;
  const canRewind = agent.transport !== "acp" && agent.sameAgent && checkpoint;
  if (!canRewind) return { kept, rewind: { type: "fresh" }, replay: true };
  return { kept, rewind: { type: "to", session_id: checkpoint.session_id, checkpoint: checkpoint.id }, replay: false };
}

function shorten(text: string): string {
  const trimmed = text.trim();
  return trimmed.length > MESSAGE_CHARS ? `${trimmed.slice(0, MESSAGE_CHARS)} …` : trimmed;
}

function lineOf(message: ThreadMessage): string {
  if (message.role === "user") return `User: ${shorten(message.text || copyText(message))}`;
  const text = message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
  return `Assistant: ${shorten(text) || "(worked without a written reply)"}`;
}

export function transcriptOf(kept: ThreadMessage[], limit = TRANSCRIPT_CHARS): string {
  const lines: string[] = [];
  let total = 0;
  for (const message of [...kept].reverse()) {
    const line = lineOf(message);
    if (total + line.length > limit && lines.length > 0) break;
    lines.unshift(line.slice(0, limit));
    total += line.length;
  }
  return lines.join("\n\n");
}

export function replayPrompt(transcript: string, prompt: string): string {
  return [
    "The user edited an earlier message, so this is a new session. The conversation before that message was:",
    "<transcript>",
    transcript,
    "</transcript>",
    "",
    prompt,
  ].join("\n");
}

export function removedChangedNotes(messages: ThreadMessage[], userId: string): boolean {
  const kept = truncateBefore(messages, userId);
  if (!kept) return false;
  return messages
    .slice(kept.length)
    .some((message) => message.role === "agent" && message.parts.some((part) => part.type === "tool" && isNotesWriteDone(part.tool)));
}

export function copyText(message: UserMessage): string {
  const text = message.text.trim();
  if (text) return text;
  return (message.attachments ?? []).map((item) => item.name).join("\n");
}
