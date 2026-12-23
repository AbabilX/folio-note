import { useEffect, useState } from "react";
import { tickedLinks, toggleUnticked } from "./model/agent-selection";
import { readyToConnect } from "./model/planned-changes";
import { useAgentLinks } from "./model/use-agent-links";
import { PlannedChangesList } from "./planned-changes-list";
import { LiquidFill } from "../../components/liquid-fill";
import "./agent-links.css";

export function OnboardingAgentsStep({ onDone }: { onDone: () => void }) {
  const { links, busy, connect } = useAgentLinks();
  const [unticked, setUnticked] = useState<string[]>([]);
  const ready = readyToConnect(links ?? []);
  const ticked = tickedLinks(ready, unticked);

  useEffect(() => {
    if (links !== null && ready.length === 0) onDone();
  }, [links, ready.length, onDone]);

  async function connectTicked() {
    const connected = await connect(ticked.map((link) => link.id));
    if (connected) onDone();
  }

  if (links === null || ready.length === 0) return null;
  return (
    <div className="onboarding al-onboarding" role="dialog" aria-modal="true" aria-label="Connect your agents">
      <div className="onboarding-card">
        <h1 className="onboarding-title">Connect your agents?</h1>
        <p className="onboarding-hint">
          We found these on this computer. Connect them so they can keep project notes in Folio Note. Nothing changes until you press Connect.
        </p>
        <ul className="al-choices">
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
        <button type="button" className="onboarding-continue" disabled={busy || ticked.length === 0} onClick={() => void connectTicked()}>
          {busy && <LiquidFill size="xs" label="Connecting" />}
          {busy ? "Connecting…" : "Connect"}
        </button>
        <button type="button" className="al-not-now" disabled={busy} onClick={onDone}>
          Not now
        </button>
      </div>
    </div>
  );
}
