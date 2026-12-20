export type AccessMode = "auto" | "manual" | "accept_edits" | "plan" | "bypass";
export type OptionCategory = "model" | "mode" | "thought_level" | "other";
export type OptionValue = { id: string; name: string; description?: string };
export type AgentOption = { id: string; name: string; description?: string; category: OptionCategory; current: string; values: OptionValue[] };
export type SlashCommand = { name: string; description?: string };
export type SessionInfo = {
  agent: string;
  session_id: string | null;
  options: AgentOption[];
  auth_methods: { id: string; name: string; description?: string }[];
  commands: SlashCommand[];
  needs_sign_in: boolean;
  access_mode: AccessMode;
  always_allowed: string[];
};
export type ToolStatus = "pending" | "running" | "completed" | "failed" | "declined";
export type ToolCard = { id: string; title: string; kind: string; status: ToolStatus; input?: unknown; output?: string; folio_tool?: string };
export type PermissionKind = "allow_once" | "allow_always" | "reject_once" | "reject_always";
export type PermissionOption = { id: string; name: string; kind: PermissionKind };
export type TurnStatus = "completed" | "cancelled" | "failed" | "refused" | "max_tokens";
export type Usage = { input_tokens?: number; output_tokens?: number; cost_usd?: number; context_used?: number; context_size?: number };
export type SetupKind = "not_installed" | "sign_in" | "update" | "account" | "config" | "other";

export type AgentEvent =
  | { type: "session_ready"; session: SessionInfo }
  | { type: "session_updated"; session: SessionInfo }
  | { type: "session_started"; session_id: string }
  | { type: "turn_started" }
  | { type: "message_delta"; item_id: string; text: string }
  | { type: "thought_delta"; item_id: string; text: string }
  | { type: "tool"; tool: ToolCard }
  | { type: "plan"; steps: { text: string; status: "pending" | "in_progress" | "completed" }[] }
  | { type: "usage"; usage: Usage }
  | { type: "permission_requested"; request: { request_id: string; tool: ToolCard; options: PermissionOption[] } }
  | { type: "permission_auto_denied"; tool: ToolCard; reason: string }
  | { type: "notice"; text: string }
  | { type: "compacted" }
  | { type: "checkpoint"; id: string }
  | { type: "setup_needed"; issue: { kind: SetupKind; message: string; action?: string } }
  | { type: "turn_ended"; end: { status: TurnStatus; message?: string; seconds: number; steps: number } }
  | { type: "exited"; reason: string | null };

export type Attachment = { kind: "image" | "pdf" | "text"; name: string; media_type: string; data: string };

export type McpServer = { name: string; command: string; args: string[] };
export type HelperStart = {
  cwd: string;
  claude_path: string;
  resume: string | null;
  fork_at?: string | null;
  mcp_servers: McpServer[];
  system_prompt: string;
  access_mode?: AccessMode;
};

export type HelperCommand =
  | ({ type: "start" } & HelperStart)
  | { type: "prompt"; text: string; attachments?: Attachment[] }
  | { type: "cancel" }
  | { type: "set_option"; option_id: string; value: string }
  | { type: "answer_permission"; request_id: string; option_id: string }
  | { type: "set_access_mode"; mode: AccessMode }
  | { type: "reset_allowed" }
  | { type: "shutdown" };
