import { useEffect, useState } from "react";
import { formatAgentNames, readyToConnect } from "./model/planned-changes";
import { useAgentLinks } from "./model/use-agent-links";
import { ConnectDialog } from "./connect-dialog";
import "./agent-links.css";

export function OnboardingAgentsStep({ onDone }: { onDone: () => void }) {
  const { links, busy, connect } = useAgentLinks();
  const [asking, setAsking] = useState(false);
  const ready = readyToConnect(links ?? []);

  useEffect(() => {
    if (links !== null && ready.length === 0) onDone();
  }, [links, ready.length, onDone]);

  async function confirmConnect() {
    const connected = await connect(ready.map((link) => link.id));
    if (connected) onDone();
    else setAsking(false);
  }

  if (links === null || ready.length === 0) return null;
  return (
    <div className="onboarding al-onboarding" role="dialog" aria-modal="true" aria-label="Connect your agents">
      <div className="onboarding-card">
        <h1 className="onboarding-title">Connect your agents?</h1>
        <p className="onboarding-hint">
          We found {formatAgentNames(ready)} on this computer. Connect them so they can keep project notes in Folio Note.
        </p>
        <button type="button" className="onboarding-continue" onClick={() => setAsking(true)}>
          Connect
        </button>
        <button type="button" className="al-not-now" onClick={onDone}>
          Not now
        </button>
      </div>
      {asking && <ConnectDialog links={ready} busy={busy} onConnect={() => void confirmConnect()} onCancel={() => setAsking(false)} />}
    </div>
  );
}
