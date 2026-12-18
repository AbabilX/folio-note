import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { AGENT_OPTIONS, COMING_KEYS } from "../model/agents";
import { isInstalled } from "../model/pick-agent";

interface AgentColumnProps {
  viewing: string;
  chosen: string;
  view: (id: string) => void;
}

export function AgentColumn({ viewing, chosen, view }: AgentColumnProps) {
  const found = useAgentStore((state) => state.found);

  return (
    <div className="ap-pick-agents">
      {AGENT_OPTIONS.map((agent) => {
        const installed = isInstalled(agent.id, found);
        const status = !installed ? "Not installed" : agent.supported ? "Ready" : "Not supported yet";
        return (
          <button
            key={agent.id}
            className={`ap-pick-agent${agent.id === viewing ? " ap-pick-agent-on" : ""}`}
            onMouseEnter={() => view(agent.id)}
            onFocus={() => view(agent.id)}
            onClick={() => view(agent.id)}
          >
            <span className={`ap-dot${installed && agent.supported ? " ap-dot-ready" : ""}`} />
            <span className="ap-pick-agent-text">
              <span className="ap-pick-agent-name">
                {agent.name}
                {agent.id === chosen && <span className="ap-pick-current">In use</span>}
              </span>
              <span className="ap-pick-agent-status">{status}</span>
            </span>
          </button>
        );
      })}
      <div className="ap-pick-divider" />
      <div className="ap-pick-soon">Your API keys — coming soon</div>
      {COMING_KEYS.map((name) => (
        <div key={name} className="ap-pick-agent ap-pick-agent-off" aria-disabled="true">
          <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={1.7} />
          <span className="ap-pick-agent-name">{name}</span>
        </div>
      ))}
    </div>
  );
}
