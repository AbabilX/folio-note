import { useAgentStore } from "../../../stores/agent-store";
import { contextPercent } from "../model/access-mode";
import { usageLabel } from "../model/usage";

const RADIUS = 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ContextRing() {
  const messages = useAgentStore((state) => state.thread.messages);
  const latest = [...messages].reverse().find((message) => message.role === "agent" && message.usage);
  const usage = latest?.role === "agent" ? latest.usage : undefined;
  const percent = contextPercent(usage);
  if (percent === null) return null;

  const dash = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;
  const label = usageLabel(usage) || `${percent}% context`;

  return (
    <span className="ap-ctx-ring" title={label} aria-label={label}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <circle className="ap-ctx-track" cx="8" cy="8" r={RADIUS} fill="none" strokeWidth="2" />
        <circle
          className="ap-ctx-fill"
          cx="8"
          cy="8"
          r={RADIUS}
          fill="none"
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dash}
          transform="rotate(-90 8 8)"
        />
      </svg>
    </span>
  );
}
