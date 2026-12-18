import type { PeachMood } from "../../../components/peach-mascot";
import { isNotesWriteTool } from "./steps";
import type { AgentReply, ThreadMessage } from "./types";

const MOOD_LABELS: Record<PeachMood, string> = {
  idle: "Ready",
  thinking: "Thinking…",
  writing: "Writing…",
  permission: "Waiting for approval",
};

function hasUnansweredPermission(reply: AgentReply): boolean {
  return reply.parts.some((part) => part.type === "permission" && part.answer.length === 0);
}

function hasActiveWriteTool(reply: AgentReply): boolean {
  return reply.parts.some(
    (part) =>
      part.type === "tool" &&
      (part.tool.status === "running" || part.tool.status === "pending") &&
      isNotesWriteTool(part.tool),
  );
}

export function deriveReplyMood(reply: AgentReply): PeachMood {
  if (hasUnansweredPermission(reply)) return "permission";
  if (!reply.running) return "idle";
  if (hasActiveWriteTool(reply)) return "writing";
  const last = reply.parts[reply.parts.length - 1];
  if (last?.type === "text") return "writing";
  return "thinking";
}

function latestAgentReply(messages: readonly ThreadMessage[]): AgentReply | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role === "agent") return message;
  }
  return null;
}

export function derivePanelMood(messages: readonly ThreadMessage[], running: boolean, starting: boolean): PeachMood {
  const latest = latestAgentReply(messages);
  if (latest) {
    const replyMood = deriveReplyMood(latest);
    if (replyMood !== "idle") return replyMood;
  }
  if (running || starting) return "thinking";
  return "idle";
}

export function moodLabel(mood: PeachMood): string {
  return MOOD_LABELS[mood];
}
