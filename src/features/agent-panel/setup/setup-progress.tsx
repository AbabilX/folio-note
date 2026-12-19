import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Loading03Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import type { InstallProgress } from "../../../stores/agent-store";
import type { AgentStatus } from "../model/agent-types";
import { orderedSetupAgents } from "../model/setup";

interface SetupProgressProps {
  agents: AgentStatus[];
  installState: Record<string, InstallProgress>;
}

export function SetupProgress({ agents, installState }: SetupProgressProps) {
  const ordered = orderedSetupAgents(agents).filter((agent) => installState[agent.id]?.phase || !agent.found);

  return (
    <div className="ap-empty ap-setup-progress-wrap" role="status" aria-live="polite">
      <div className="ap-setup-halo">
        <PeachMascot mood="thinking" size={54} />
      </div>
      <p className="ap-empty-lead">Setting up agents…</p>
      <p className="ap-setup-sub">Installing in the background. You can sign in as soon as this finishes.</p>
      <progress className="ap-setup-bar" aria-label="Setting up agents" />
      <ul className="ap-setup-steps">
        {ordered.map((agent) => {
          const state = installState[agent.id];
          const phase = agent.found ? "done" : state?.phase ?? "idle";
          return (
            <li key={agent.id} className={`ap-setup-step ap-setup-step-${phase}`}>
              <span className="ap-setup-step-icon" aria-hidden="true">
                {phase === "done" && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.4} />}
                {phase === "installing" && <HugeiconsIcon icon={Loading03Icon} size={13} strokeWidth={2.2} className="ap-step-spin" />}
                {phase === "error" && <HugeiconsIcon icon={Alert02Icon} size={13} strokeWidth={2} />}
              </span>
              <span className="ap-setup-step-name">{agent.name}</span>
              <span className="ap-setup-step-label">
                {phase === "done" ? "Installed" : phase === "installing" ? "Installing…" : phase === "error" ? "Failed" : "Waiting"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
