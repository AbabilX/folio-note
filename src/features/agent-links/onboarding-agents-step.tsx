import { useState } from "react";
import { tickedLinks, toggleUnticked } from "./model/agent-selection";
import { readyToConnect } from "./model/planned-changes";
import { useAgentLinks } from "./model/use-agent-links";
import { PlannedChangesList } from "./planned-changes-list";
import { LiquidFill } from "../../components/liquid-fill";
import "./agent-links.css";

export function OnboardingAgentsStep({ onConnecting }: { onConnecting: (connecting: boolean) => void }) {
  const { links, busy, connect } = useAgentLinks();
  const [unticked, setUnticked] = useState<string[]>([]);
  const [problem, setProblem] = useState(false);
  const ready = readyToConnect(links ?? []);
  const ticked = tickedLinks(ready, unticked);

  async function connectTicked() {
    setProblem(false);
    onConnecting(true);
    try {
      const connected = await connect(ticked.map((link) => link.id));
      if (!connected) setProblem(true);
    } finally {
      onConnecting(false);
    }
  }

  return (
    <div className="welcome-installed-agents" aria-busy={busy}>
      {links === null && <LiquidFill size="xs" label="Checking for installed agents" />}
      {links && ready.length === 0 && <p className="welcome-note">You can also connect local agents later in Settings → Agents.</p>}
      {ready.length > 0 && (
        <>
          <ul className="al-choices" aria-label="Installed agents">
            {ready.map((link) => (
              <li key={link.id} className="al-choice">
                <label className="al-choice-row">
                  <input
                    type="checkbox"
                    checked={!unticked.includes(link.id)}
                    disabled={busy}
                    onChange={() => setUnticked(toggleUnticked(unticked, link.id))}
                  />
                  <span className="al-choice-name">{link.name}</span>
                </label>
                <details className="al-choice-details">
                  <summary>What changes</summary>
                  <PlannedChangesList link={link} />
                </details>
              </li>
            ))}
          </ul>
          <button type="button" className="st-button" disabled={busy || ticked.length === 0} onClick={() => void connectTicked()}>
            {busy && <LiquidFill size="xs" label="Connecting agents" />}
            Connect selected agents
          </button>
        </>
      )}
      {problem && <p className="welcome-error" role="alert">Some agents couldn’t connect. Try again or continue setup.</p>}
    </div>
  );
}
