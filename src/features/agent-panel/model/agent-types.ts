export type AgentId = "claude" | "gemini" | "openrouter" | "chatgpt";

export interface InstallOption {
  label: string;
  command: string;
  recommended: boolean;
}

export interface AgentStatus {
  id: string;
  name: string;
  description: string;
  transport: "claude_sdk" | "acp" | "openrouter" | "chatgpt";
  found: boolean;
  path: string;
  version: string | null;
  ready: boolean;
  signed_in: boolean | null;
  problem: string | null;
  install: InstallOption[];
  login_command: string;
  setup: string;
  docs_url: string;
  secrets: { name: string; set: boolean }[];
}

export interface OptionValue {
  id: string;
  name: string;
  description?: string;
}

export type OptionCategory = "model" | "mode" | "thought_level" | "other";

export interface AgentOption {
  id: string;
  name: string;
  description?: string;
  category: OptionCategory;
  current: string;
  values: OptionValue[];
}

export interface AuthMethod {
  id: string;
  name: string;
  description?: string;
}

export interface PromptSupport {
  images: boolean;
  pdfs: boolean;
}

export type AccessMode = "auto" | "manual" | "accept_edits" | "plan" | "bypass";

export interface SessionInfo {
  agent: string;
  session_id: string | null;
  options: AgentOption[];
  auth_methods: AuthMethod[];
  commands: { name: string; description?: string }[];
  needs_sign_in: boolean;
  prompt_support?: PromptSupport;
  access_mode: AccessMode;
  access_modes: AccessMode[];
  always_allowed?: string[];
}

export type ToolStatus = "pending" | "running" | "completed" | "failed" | "declined";

export interface ToolCard {
  id: string;
  title: string;
  kind: string;
  status: ToolStatus;
  input?: unknown;
  output?: string;
  folio_tool?: string;
}

export type PermissionKind = "allow_once" | "allow_always" | "reject_once" | "reject_always";

export interface PermissionOption {
  id: string;
  name: string;
  kind: PermissionKind;
}

export interface PermissionRequest {
  request_id: string;
  tool: ToolCard;
  options: PermissionOption[];
}

export interface PlanStep {
  text: string;
  status: "pending" | "in_progress" | "completed";
}

export interface Usage {
  input_tokens?: number;
  output_tokens?: number;
  cost_usd?: number;
  context_used?: number;
  context_size?: number;
}

export type SetupKind = "not_installed" | "sign_in" | "update" | "account" | "config" | "other";

export interface SetupIssue {
  kind: SetupKind;
  message: string;
  action?: string;
}

export type TurnStatus = "completed" | "cancelled" | "failed" | "refused" | "max_tokens";

export interface TurnEnd {
  status: TurnStatus;
  message?: string;
  seconds: number;
  steps: number;
}

export type Rewind = { type: "fresh" } | { type: "to"; session_id: string; checkpoint: string };

export type AgentEvent =
  | { type: "session_ready"; session: SessionInfo }
  | { type: "session_updated"; session: SessionInfo }
  | { type: "session_started"; session_id: string }
  | { type: "turn_started" }
  | { type: "message_delta"; item_id: string; text: string }
  | { type: "thought_delta"; item_id: string; text: string }
  | { type: "tool"; tool: ToolCard }
  | { type: "plan"; steps: PlanStep[] }
  | { type: "usage"; usage: Usage }
  | { type: "permission_requested"; request: PermissionRequest }
  | { type: "permission_auto_denied"; tool: ToolCard; reason: string }
  | { type: "notice"; text: string }
  | { type: "compacted" }
  | { type: "checkpoint"; id: string }
  | { type: "setup_needed"; issue: SetupIssue }
  | { type: "turn_ended"; end: TurnEnd }
  | { type: "exited"; reason: string | null };
