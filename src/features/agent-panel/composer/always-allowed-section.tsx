import { useAgentStore } from "../../../stores/agent-store";
import { allowedToolLabels } from "../model/always-allowed";
import { resetAlwaysAllowed } from "../model/session-actions";

export function AlwaysAllowedSection() {
  const session = useAgentStore((state) => state.session);
  const labels = allowedToolLabels(session);
  if (labels.length === 0) return null;
  return (
    <div className="ap-access-allowed">
      <span className="ap-access-allowed-title">Always allowed in this chat</span>
      <span className="ap-access-allowed-list">{labels.join(", ")}</span>
      <button type="button" className="ap-access-allowed-reset" onClick={() => void resetAlwaysAllowed()}>
        Reset
      </button>
    </div>
  );
}
