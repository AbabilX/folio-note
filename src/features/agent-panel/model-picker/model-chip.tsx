import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { chipParts } from "../model/options";
import { agentName } from "../model/setup";
import { ModelPicker } from "./model-picker";

export function ModelChip() {
  const agent = useAgentPrefsStore((state) => state.agent);
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const { name, variant, agent: agentLabel } = chipParts(session, agentName(agents, agent));

  function toggle(button: HTMLButtonElement) {
    if (anchor) return setAnchor(null);
    const rect = button.getBoundingClientRect();
    setAnchor({ x: rect.left, y: rect.top - 4, width: rect.width, height: 0 });
  }

  return (
    <div className="ap-chip-holder">
      <button
        type="button"
        data-model-picker
        className={`ap-model-chip${anchor ? " ap-model-chip-on" : ""}`}
        onClick={(event) => toggle(event.currentTarget)}
        aria-expanded={anchor !== null}
        title={agentLabel ? `${name} through ${agentLabel}` : name}
      >
        <span className="ap-model-chip-text">{name}</span>
        {variant && <span className="ap-model-chip-variant">{variant}</span>}
        {agentLabel && <span className="ap-model-chip-agent">· {agentLabel}</span>}
        <HugeiconsIcon icon={ArrowDown01Icon} size={12} strokeWidth={2} />
      </button>
      {anchor && <ModelPicker anchor={anchor} close={() => setAnchor(null)} />}
    </div>
  );
}
