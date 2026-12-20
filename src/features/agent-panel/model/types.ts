import type { AttachmentSummary } from "./attachments";
import type { AccessMode, PermissionRequest, PlanStep, SetupIssue, ToolCard, TurnEnd, Usage } from "./agent-types";

export type ReplyPart =
  | { type: "text"; itemId: string; text: string }
  | { type: "thought"; itemId: string; text: string }
  | { type: "tool"; tool: ToolCard }
  | { type: "permission"; request: PermissionRequest; answer: string }
  | { type: "blocked"; tool: ToolCard; reason: string }
  | { type: "plan"; steps: PlanStep[] }
  | { type: "notice"; text: string }
  | { type: "compacted"; text: string; summary?: string }
  | { type: "setup"; issue: SetupIssue }
  | { type: "error"; message: string };

export interface ContextItem {
  id: number;
  title: string;
  kind?: string;
  excerpt?: string;
  key?: string;
}

export interface UserMessage {
  role: "user";
  id: string;
  text: string;
  context: ContextItem[];
  attachments?: AttachmentSummary[];
  rewind_notice?: boolean;
}

export interface Checkpoint {
  session_id: string;
  id: string;
}

export interface AgentReply {
  role: "agent";
  id: string;
  parts: ReplyPart[];
  running: boolean;
  end?: TurnEnd;
  endedAt?: number;
  usage?: Usage;
  checkpoint?: Checkpoint;
}

export type ThreadMessage = UserMessage | AgentReply;

export interface AgentThread {
  id: string;
  title: string;
  agent: string;
  model: string;
  session_id: string;
  updated_at: number;
  messages: ThreadMessage[];
  access_mode?: AccessMode;
}

export interface ThreadSummary {
  id: string;
  title: string;
  agent: string;
  updated_at: number;
}
