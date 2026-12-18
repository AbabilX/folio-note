import type { AgentStatus, AuthMethod, InstallOption, SessionInfo } from "./agent-types";

export type AgentSetup =
  | { status: "ready" }
  | { status: "not_installed"; install: InstallOption[] }
  | { status: "problem"; message: string }
  | { status: "needs_sign_in"; methods: AuthMethod[]; loginCommand: string; secrets: AgentStatus["secrets"] };

export function setupFor(agent: AgentStatus, session: SessionInfo | null): AgentSetup {
  if (!agent.found) return { status: "not_installed", install: agent.install };
  if (!agent.ready) return { status: "problem", message: agent.problem ?? "This agent can't start." };
  if (session?.agent === agent.id && session.needs_sign_in) {
    return { status: "needs_sign_in", methods: session.auth_methods, loginCommand: agent.login_command, secrets: agent.secrets };
  }
  return { status: "ready" };
}

export function pickAgent(agents: AgentStatus[], saved: string): string {
  const ready = agents.filter((agent) => agent.ready);
  if (ready.some((agent) => agent.id === saved)) return saved;
  return ready[0]?.id ?? (saved || "claude");
}

export function agentName(agents: AgentStatus[], id: string): string {
  const found = agents.find((agent) => agent.id === id);
  if (found) return found.name;
  if (!id) return "Agent";
  return id.charAt(0).toUpperCase() + id.slice(1);
}
