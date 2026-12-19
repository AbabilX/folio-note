import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { chipParts } from "../model/options";
import { agentName } from "../model/setup";
import { ModelBrandIcon } from "./model-brand-icon";
import { ModelPicker } from "./model-picker";

export function ModelChip() {
  const agent = useAgentPrefsStore((state) => state.agent);
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const { name, variant, agent: agentLabel, brand } = chipParts(session, agentName(agents, agent));

  function toggle(button: HTMLButtonElement) {
    if (anchor) return setAnchor(null);
    const rect = button.getBoundingClientRect();
    setAnchor({ x: rect.left, y: rect.top - 6, width: rect.width, height: 0 });
  }

  const label = variant ? `${name} ${variant}` : name;
  const title = agentLabel ? `${label} · ${agentLabel}` : label;

  return (
    <div className="ap-chip-holder">
      <button
        type="button"
        data-model-picker
        className={`ap-model-chip${anchor ? " ap-model-chip-on" : ""}`}
        onClick={(event) => toggle(event.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        title={title}
      >
        {brand !== "generic" && <ModelBrandIcon brand={brand} size={15} />}
        <span className="ap-model-chip-text">{name}</span>
        {variant && <span className="ap-model-chip-variant">{variant}</span>}
        <HugeiconsIcon className="ap-model-chip-caret" icon={ArrowDown01Icon} size={12} strokeWidth={2} />
      </button>
      {anchor && <ModelPicker anchor={anchor} close={() => setAnchor(null)} />}
    </div>
  );
}
