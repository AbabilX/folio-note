import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Download04Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { installAllMissingAgents } from "../model/session-actions";
import { agentName, installableAgents, orderedSetupAgents, setupFor } from "../model/setup";
import { AgentCard } from "../setup/agent-card";
import { SetupProgress } from "../setup/setup-progress";
import { CopyButton } from "./copy-button";
import { LiquidFill } from "../../../components/liquid-fill";

export function EmptyThread() {
  const agents = useAgentStore((state) => state.agents);
  const loaded = useAgentStore((state) => state.loaded);
  const session = useAgentStore((state) => state.session);
  const setupIssue = useAgentStore((state) => state.setupIssue);
  const starting = useAgentStore((state) => state.starting);
  const installState = useAgentStore((state) => state.installState);
  const loadAgents = useAgentStore((state) => state.loadAgents);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const activeId = useAgentPrefsStore((state) => state.agent);

  const ordered = orderedSetupAgents(agents);
  const active = agents.find((item) => item.id === activeId);
  const setup = active ? setupFor(active, session) : null;
  const installingAny = Object.values(installState).some((entry) => entry.phase === "installing");
  const programs = installableAgents(agents);
  const noneInstalled = loaded && programs.length > 0 && programs.every((item) => !item.found) && agents.every((item) => !item.ready);
  const noneReady = loaded && agents.length > 0 && agents.every((item) => !item.ready);
  const activeNeedsSetup = loaded && active && setup && setup.status !== "ready";

  if (installingAny) {
    return <SetupProgress agents={agents} installState={installState} />;
  }

  if (noneInstalled) {
    const failedAgents = ordered.filter((agent) => installState[agent.id]?.phase === "error");
    const hasFailed = failedAgents.length > 0;
    return (
      <div className="ap-empty ap-setup-hero">
        <PeachMascot mood="idle" size={56} className="ap-empty-mascot" />
        <p className="ap-empty-lead">Set up your agents</p>
        <p className="ap-setup-sub">
          Folio Note installs Antigravity and Claude Code silently in the background — then you can sign in with Google right here.
        </p>
        {hasFailed && (
          <div className="ap-setup-errors" role="alert">
            {failedAgents.map((agent) => (
              <div key={agent.id} className="ap-setup-problem">
                <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
                <span>{installState[agent.id]?.error}</span>
              </div>
            ))}
          </div>
        )}
        <div className="ap-setup-hero-actions">
          <button
            type="button"
            className="ap-setup-btn ap-setup-btn-primary ap-setup-btn-lg"
            onClick={() => void installAllMissingAgents()}
          >
            <HugeiconsIcon icon={hasFailed ? RefreshIcon : Download04Icon} size={14} strokeWidth={2} />
            {hasFailed ? "Retry setup" : "Set up agents"}
          </button>
          <button type="button" className="ap-setup-link" onClick={() => void loadAgents()}>
            Already installed? Check again
          </button>
          <button type="button" className="ap-setup-link" onClick={() => setSetupOpen(true)}>
            Or use your ChatGPT plan or an OpenRouter API key
          </button>
        </div>
        <details className="ap-manual-details ap-manual-hero" open={hasFailed}>
          <summary className="ap-manual-summary">Or install manually</summary>
          <div className="ap-manual-list">
            {installableAgents(ordered).map((agent) => {
              const primary = agent.install.find((item) => item.recommended) ?? agent.install[0];
              if (!primary) return null;
              return (
                <div key={agent.id} className="ap-manual-item">
                  <span className="ap-manual-item-label">
                    {agent.name} ({primary.label})
                  </span>
                  <div className="ap-install-cmd">
                    <code>{primary.command}</code>
                    <CopyButton text={primary.command} />
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    );
  }

  if (noneReady) {
    return (
      <div className="ap-empty ap-empty-cards">
        <p className="ap-empty-lead">Set up an agent to start</p>
        <p>Folio Note runs your agents in the background with your own sign-in.</p>
        {ordered.map((item) => (
          <AgentCard key={item.id} agent={item} session={session} active={item.id === activeId} />
        ))}
      </div>
    );
  }

  if (activeNeedsSetup) {
    const otherCards = ordered.filter((item) => item.id !== active.id);
    const noneSignedIn = ordered.every((item) => !item.ready || item.signed_in === false);
    return (
      <div className="ap-empty ap-empty-cards">
        {noneSignedIn && (
          <>
            <PeachMascot mood="idle" size={48} className="ap-empty-mascot" />
            <p className="ap-empty-lead">Sign in to start chatting</p>
            <p className="ap-setup-sub">Your agents are ready. Sign in once in your browser to connect.</p>
          </>
        )}
        <AgentCard agent={active} session={session} active issue={setupIssue} />
        {noneSignedIn &&
          otherCards.map((item) => (
            <AgentCard key={item.id} agent={item} session={session} active={false} />
          ))}
        {!noneSignedIn && (
          <button type="button" className="ap-setup-link" onClick={() => setSetupOpen(true)}>
            View all agents
          </button>
        )}
      </div>
    );
  }

  const name = agentName(agents, activeId);

  return (
    <div className="ap-empty">
      <PeachMascot mood={starting ? "thinking" : "idle"} size={56} className="ap-empty-mascot" />
      <p className="ap-empty-lead">Ask {name} about your notes</p>
      <p>It can search, read and write pages here. Type @ or drag a page in to give it context.</p>
      {starting && (
        <p className="ap-empty-status">
          <LiquidFill size="xs" label={`Starting ${name}`} />
          Starting {name}…
        </p>
      )}
    </div>
  );
}
