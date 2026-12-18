export type AgentKind = "claude" | "gemini";

export type AgentEvent =
  | { kind: "started"; session_id: string }
  | { kind: "text"; text: string; delta: boolean }
  | { kind: "tool_use"; id: string; name: string; input: string }
  | { kind: "tool_result"; id: string; text: string; is_error: boolean }
  | { kind: "error"; message: string }
  | { kind: "done"; seconds: number; steps: number; session_id: string; stopped: boolean };

export type ReplyPart =
  | { type: "text"; text: string }
  | { type: "tool"; id: string; name: string; input: string; output: string; isError: boolean; finished: boolean }
  | { type: "error"; message: string };

export interface ContextItem {
  id: number;
  title: string;
  kind?: string;
}

export interface UserMessage {
  role: "user";
  id: string;
  text: string;
  context: ContextItem[];
}

export interface AgentReply {
  role: "agent";
  id: string;
  parts: ReplyPart[];
  running: boolean;
  seconds?: number;
  steps?: number;
  stopped?: boolean;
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
}

export interface ThreadSummary {
  id: string;
  title: string;
  agent: string;
  updated_at: number;
}

export interface FoundAgent {
  name: string;
  path: string;
  found: boolean;
}
