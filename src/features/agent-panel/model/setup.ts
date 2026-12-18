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

export interface SecretFieldMeta {
  label: string;
  placeholder: string;
  savedLabel: string;
  openLabel: string;
  sensitive: boolean;
  defaultOpenWhenSignIn: boolean;
}

export function secretFieldMeta(name: string): SecretFieldMeta {
  if (name === "GEMINI_API_KEY") {
    return {
      label: "Gemini API key (GEMINI_API_KEY)",
      placeholder: "Paste Gemini API key",
      savedLabel: "API key saved",
      openLabel: "Use an API key",
      sensitive: true,
      defaultOpenWhenSignIn: true,
    };
  }
  if (name === "GOOGLE_CLOUD_PROJECT") {
    return {
      label: "Google Cloud Project ID (Enterprise)",
      placeholder: "e.g. my-company-project",
      savedLabel: "Project ID saved",
      openLabel: "Set Google Cloud Project",
      sensitive: false,
      defaultOpenWhenSignIn: false,
    };
  }
  return {
    label: name,
    placeholder: "Paste value",
    savedLabel: `${name} saved`,
    openLabel: `Set ${name}`,
    sensitive: true,
    defaultOpenWhenSignIn: false,
  };
}

export interface AuthMethodView {
  id: string;
  label: string;
  primary: boolean;
  needsSecret?: string;
}

export function orderAuthMethods(agentId: string, methods: AuthMethod[]): AuthMethod[] {
  if (agentId !== "gemini") return methods;
  const google = methods.filter((method) => method.id === "oauth-personal");
  return google.length > 0 ? google : methods;
}

export function authMethodView(agentId: string, method: AuthMethod, _secrets: AgentStatus["secrets"]): AuthMethodView {
  if (agentId === "gemini" && method.id === "oauth-personal") {
    return { id: method.id, label: "Continue with Google", primary: true };
  }
  return { id: method.id, label: method.name, primary: true };
}
