import { useState } from "react";
import { CenterDialog } from "../../../components/center-dialog";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { restartSession } from "../model/session-lifecycle";
import { orderedSetupAgents, pickAgent } from "../model/setup";
import { AgentCard } from "./agent-card";
import { LiquidFill } from "../../../components/liquid-fill";

export function SetupDialog() {
  const open = useAgentStore((state) => state.setupOpen);
  const setOpen = useAgentStore((state) => state.setSetupOpen);
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const setupIssue = useAgentStore((state) => state.setupIssue);
  const loadAgents = useAgentStore((state) => state.loadAgents);
  const activeAgent = useAgentPrefsStore((state) => state.agent);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    const list = await loadAgents();
    const prefs = useAgentPrefsStore.getState();
    const chosen = pickAgent(list, prefs.agent);
    if (chosen !== prefs.agent) prefs.setAgent(chosen);
    await restartSession();
    setRefreshing(false);
  }

  return (
    <CenterDialog
      open={open}
      onClose={() => setOpen(false)}
      title="Agents"
      width={500}
      footer={
        <div className="ap-setup-dialog-foot">
          <span className="ap-setup-foot-note">Folio Note runs your installed agents with your own sign-in, your ChatGPT plan, or OpenRouter with your own key.</span>
          <button type="button" className="cd-button" disabled={refreshing} onClick={() => void refresh()}>
            {refreshing && <LiquidFill size="xs" label="Checking agents" />}
            {refreshing ? "Checking…" : "Check again"}
          </button>
        </div>
      }
    >
      <div className="ap-setup-list">
        {orderedSetupAgents(agents).map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            session={session}
            active={agent.id === activeAgent}
            issue={agent.id === activeAgent ? setupIssue : null}
            onSelect={() => setOpen(false)}
          />
        ))}
      </div>
    </CenterDialog>
  );
}
