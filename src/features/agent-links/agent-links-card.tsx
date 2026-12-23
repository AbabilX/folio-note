import { useState } from "react";
import type { AgentLink } from "./model/agent-link-types";
import { linkState } from "./model/planned-changes";
import { useAgentLinks } from "./model/use-agent-links";
import { ConnectDialog } from "./connect-dialog";
import "./agent-links.css";
import { LiquidFill } from "../../components/liquid-fill";

export function AgentLinksCard() {
  const { links, busy, connect, disconnect } = useAgentLinks();
  const [asking, setAsking] = useState<AgentLink | null>(null);

  async function confirmConnect() {
    if (!asking) return;
    await connect([asking.id]);
    setAsking(null);
  }

  return (
    <section className="st-group">
      <h3 className="st-group-title">Use Folio Note from your agents</h3>
      <div className="st-group-card">
        {links === null && <div className="st-row st-row-description"><LiquidFill size="xs" label="Looking for agents" />Looking for agents…</div>}
        {links?.map((link) => (
          <div key={link.id} className="st-row">
            <div className="st-row-text">
              <div className="st-row-label">{link.name}</div>
              <div className="st-row-description">{linkState(link)}</div>
            </div>
            {link.installed && (
              <button
                type="button"
                className="st-button"
                disabled={busy}
                onClick={() => (link.connected ? void disconnect(link.id) : setAsking(link))}
              >
                {link.connected ? "Disconnect" : "Connect"}
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="st-group-note">Lets Claude Code, Claude Desktop, Antigravity or Gemini CLI save notes here. Claude Desktop needs a restart after connecting.</p>
      {asking && <ConnectDialog links={[asking]} busy={busy} onConnect={() => void confirmConnect()} onCancel={() => setAsking(null)} />}
    </section>
  );
}
