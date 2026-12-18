import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { agentOption, modelFor } from "../model/agents";
import { isInstalled } from "../model/pick-agent";

export function ModelColumn({ agentId, done }: { agentId: string; done: () => void }) {
  const found = useAgentStore((state) => state.found);
  const prefs = useAgentPrefsStore();
  const agent = agentOption(agentId);
  const current = prefs.agent === agentId ? modelFor(agentId, prefs.models) : null;

  if (!isInstalled(agentId, found)) {
    return (
      <div className="ap-pick-models ap-pick-help">
        <p>{agent.name} is not on this computer. Install it in Terminal, then reopen the panel:</p>
        <code>{agent.install}</code>
      </div>
    );
  }
  if (!agent.supported) {
    return (
      <div className="ap-pick-models ap-pick-help">
        <p>{agent.note}</p>
      </div>
    );
  }

  return (
    <div className="ap-pick-models" role="listbox">
      {agent.models.map((model) => (
        <button
          key={model.id}
          role="option"
          aria-selected={model.id === current}
          className={`ap-pick-model${model.id === current ? " ap-pick-model-on" : ""}`}
          onClick={() => {
            prefs.setAgent(agentId);
            prefs.setModel(agentId, model.id);
            done();
          }}
        >
          <span className="ap-pick-model-name">{model.name}</span>
          <span className="ap-pick-model-note">{model.note}</span>
        </button>
      ))}
    </div>
  );
}
