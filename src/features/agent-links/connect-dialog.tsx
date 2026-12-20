import { CenterDialog } from "../../components/center-dialog";
import type { AgentLink } from "./model/agent-link-types";
import { WHAT_AGENTS_WILL_DO, plannedChanges } from "./model/planned-changes";
import { LiquidFill } from "../../components/liquid-fill";

interface ConnectDialogProps {
  links: AgentLink[];
  busy: boolean;
  onConnect: () => void;
  onCancel: () => void;
}

export function ConnectDialog({ links, busy, onConnect, onCancel }: ConnectDialogProps) {
  const footer = (
    <>
      <button type="button" className="cd-button" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <button type="button" className="cd-button al-primary" autoFocus onClick={onConnect} disabled={busy}>
        {busy && <LiquidFill size="xs" label="Connecting" />}
        {busy ? "Connecting…" : "Connect"}
      </button>
    </>
  );

  return (
    <CenterDialog open title="Connect Folio Note to your agents" onClose={busy ? () => {} : onCancel} footer={footer}>
      <div className="al-dialog">
        <p className="al-dialog-lead">{WHAT_AGENTS_WILL_DO}</p>
        {links.map((link) => (
          <section key={link.id} className="al-dialog-agent">
            <h3 className="al-dialog-name">{link.name}</h3>
            <ul className="al-dialog-changes">
              {plannedChanges(link).map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="al-dialog-note">Disconnect removes exactly these changes. Nothing happens until you press Connect.</p>
      </div>
    </CenterDialog>
  );
}
