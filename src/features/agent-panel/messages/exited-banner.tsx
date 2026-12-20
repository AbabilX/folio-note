import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { restartSession } from "../model/session-lifecycle";
import { LiquidFill } from "../../../components/liquid-fill";

export function ExitedBanner() {
  const exited = useAgentStore((state) => state.exited);
  const starting = useAgentStore((state) => state.starting);

  if (!exited) return null;

  return (
    <div className="ap-exited" role="status">
      <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
      <span className="ap-exited-text" title={exited}>
        Agent stopped
      </span>
      <span className="ap-exited-sep" aria-hidden="true">—</span>
      <button type="button" className="ap-exited-btn" disabled={starting} onClick={() => void restartSession()}>
        {starting ? <LiquidFill size="xs" label="Restarting agent" /> : <HugeiconsIcon icon={RefreshIcon} size={12} strokeWidth={2} />}
        {starting ? "Restarting…" : "Restart"}
      </button>
    </div>
  );
}
