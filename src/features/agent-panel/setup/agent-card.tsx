import type { AgentStatus, SessionInfo, SetupIssue } from "../model/agent-types";
import { AgentSetupCard } from "./agent-setup-card";
import { ChatGptCard } from "./chatgpt";
import { OpenRouterCard } from "./openrouter";

interface AgentCardProps {
  agent: AgentStatus;
  session: SessionInfo | null;
  active: boolean;
  issue?: SetupIssue | null;
  onSelect?: () => void;
}

export function AgentCard({ agent, session, active, issue, onSelect }: AgentCardProps) {
  if (agent.transport === "openrouter") return <OpenRouterCard active={active} issue={issue} onSelect={onSelect} />;
  if (agent.transport === "chatgpt") return <ChatGptCard active={active} onSelect={onSelect} />;
  return <AgentSetupCard agent={agent} session={session} active={active} issue={issue} onSelect={onSelect} />;
}
