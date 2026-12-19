import type { AgentStatus, SessionInfo } from "./agent-types";

export function agentStatus(change: Partial<AgentStatus>): AgentStatus {
  return {
    id: "claude",
    name: "Claude Code",
    description: "",
    transport: "claude_sdk",
    found: true,
    path: "/bin/claude",
    version: "2.0.0",
    ready: true,
    signed_in: true,
    problem: null,
    install: [{ label: "npm", command: "npm i -g @anthropic-ai/claude-code", recommended: true }],
    login_command: "claude",
    setup: "Run claude and /login",
    docs_url: "https://example.com",
    secrets: [],
    ...change,
  };
}

export function sessionInfo(change: Partial<SessionInfo> = {}): SessionInfo {
  return {
    agent: "claude",
    session_id: null,
    auth_methods: [],
    commands: [],
    needs_sign_in: false,
    access_mode: "manual",
    access_modes: ["auto", "manual", "accept_edits", "plan", "bypass"],
    options: [
      { id: "model", name: "Model", category: "model", current: "default", values: [{ id: "default", name: "Default (Opus)" }, { id: "sonnet", name: "Sonnet" }] },
      { id: "effort", name: "Effort", category: "thought_level", current: "high", values: [{ id: "default", name: "Default" }, { id: "high", name: "High" }] },
      { id: "mode", name: "Mode", category: "mode", current: "default", values: [{ id: "default", name: "Ask" }, { id: "plan", name: "Plan" }] },
    ],
    ...change,
  };
}
