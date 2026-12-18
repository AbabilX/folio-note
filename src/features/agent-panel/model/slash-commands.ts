import type { SessionInfo } from "./agent-types";
import type { AgentReply, ThreadMessage } from "./types";

export interface CommandChoice {
  name: string;
  description: string;
  cairn: boolean;
}

export const CAIRN_COMPACT: CommandChoice = {
  name: "compact",
  description: "Summarize this thread and continue in a fresh session",
  cairn: true,
};

export const COMPACTED_TEXT = "Conversation compacted";
export const CONTINUED_TEXT = "Compacted — continued in a new session";

export const SUMMARY_REQUEST = [
  "Write a concise summary of our conversation so far so a fresh session can continue it.",
  "Keep decisions, open tasks, names, page titles and ids, and anything the user asked to remember.",
  "Reply with only the summary.",
].join(" ");

export function commandsFor(session: SessionInfo | null): CommandChoice[] {
  if (!session) return [];
  const own = session.commands.map((command) => ({ name: command.name, description: command.description ?? "", cairn: false }));
  if (own.some((command) => command.name === CAIRN_COMPACT.name)) return own;
  return [...own, CAIRN_COMPACT];
}

export function slashQuery(text: string): string | null {
  const match = text.match(/^\/(\S*)$/);
  return match ? match[1].toLowerCase() : null;
}

export function matchingCommands(commands: CommandChoice[], query: string): CommandChoice[] {
  const starts = commands.filter((command) => command.name.toLowerCase().startsWith(query));
  const contains = commands.filter((command) => !starts.includes(command) && command.name.toLowerCase().includes(query));
  return [...starts, ...contains];
}

export function commandOf(text: string, commands: CommandChoice[]): CommandChoice | null {
  const match = text.trim().match(/^\/(\S+)(\s|$)/);
  if (!match) return null;
  return commands.find((command) => command.name === match[1]) ?? null;
}

export function compactSummary(messages: ThreadMessage[]): string | null {
  const last = messages[messages.length - 1];
  if (!last || last.role !== "agent") return null;
  const marker = last.parts.find((part) => part.type === "compacted");
  return marker?.type === "compacted" && marker.summary ? marker.summary : null;
}

export function seededPrompt(summary: string, prompt: string): string {
  return [
    "This thread was compacted. Summary of the earlier conversation:",
    "<summary>",
    summary,
    "</summary>",
    "",
    prompt,
  ].join("\n");
}

export function summaryOf(reply: AgentReply): string {
  return reply.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n\n")
    .trim();
}

export function markContinued(reply: AgentReply, summary: string): AgentReply {
  return { ...reply, parts: [...reply.parts, { type: "compacted", text: CONTINUED_TEXT, summary }] };
}
