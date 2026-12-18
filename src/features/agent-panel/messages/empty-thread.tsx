import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { agentName, setupFor } from "../model/setup";
import { AgentSetupCard } from "../setup/agent-setup-card";

export function EmptyThread() {
  const agents = useAgentStore((state) => state.agents);
  const loaded = useAgentStore((state) => state.loaded);
  const session = useAgentStore((state) => state.session);
  const setupIssue = useAgentStore((state) => state.setupIssue);
  const starting = useAgentStore((state) => state.starting);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const activeId = useAgentPrefsStore((state) => state.agent);

  const active = agents.find((item) => item.id === activeId);
  const setup = active ? setupFor(active, session) : null;
  const noneReady = loaded && agents.length > 0 && agents.every((item) => !item.ready);
  const activeNeedsSetup = loaded && active && setup && setup.status !== "ready";

  if (noneReady) {
    return (
      <div className="ap-empty ap-empty-cards">
        <p className="ap-empty-lead">Set up an agent to start</p>
        <p>Folio Note uses the agent you already have on this computer.</p>
        {agents.map((item) => (
          <AgentSetupCard key={item.id} agent={item} session={session} active={item.id === activeId} />
        ))}
      </div>
    );
  }

  if (activeNeedsSetup) {
    return (
      <div className="ap-empty ap-empty-cards">
        <AgentSetupCard agent={active} session={session} active issue={setupIssue} />
        <button type="button" className="ap-setup-link" onClick={() => setSetupOpen(true)}>
          View all agents
        </button>
      </div>
    );
  }

  const name = agentName(agents, activeId);

  return (
    <div className="ap-empty">
      <span className="ap-empty-mark">
        <HugeiconsIcon icon={SparklesIcon} size={24} strokeWidth={1.5} />
      </span>
      <p className="ap-empty-lead">Ask {name} about your notes</p>
      <p>It can search, read and write pages here. Type @ or drag a page in to give it context.</p>
      {starting && <p className="ap-empty-status">Starting {name}…</p>}
    </div>
  );
}
