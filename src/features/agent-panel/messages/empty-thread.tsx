import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { AGENT_OPTIONS, agentOption } from "../model/agents";
import { isInstalled } from "../model/pick-agent";

export function EmptyThread() {
  const found = useAgentStore((state) => state.found);
  const detected = useAgentStore((state) => state.detected);
  const agent = useAgentPrefsStore((state) => state.agent);
  const supported = AGENT_OPTIONS.filter((option) => option.supported);
  const noneInstalled = detected && !supported.some((option) => isInstalled(option.id, found));

  return (
    <div className="ap-empty">
      <span className="ap-empty-mark">
        <HugeiconsIcon icon={SparklesIcon} size={24} strokeWidth={1.5} />
      </span>
      {noneInstalled ? (
        <>
          <p className="ap-empty-lead">Install an agent to start</p>
          <p>Cairn uses the agent you already have. Install one, then reopen this panel:</p>
          {supported.map((option) => (
            <code key={option.id} className="ap-empty-install">{option.install}</code>
          ))}
        </>
      ) : (
        <>
          <p className="ap-empty-lead">Ask {agentOption(agent).name} about your notes</p>
          <p>It can search, read and write pages here. Type @ or drag a page in to give it context.</p>
        </>
      )}
    </div>
  );
}
