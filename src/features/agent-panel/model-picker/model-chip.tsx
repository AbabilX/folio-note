import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { chipParts } from "./picker-rows";
import { ModelPicker } from "./model-picker";

export function ModelChip() {
  const prefs = useAgentPrefsStore();
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const { name, variant } = chipParts(prefs);

  function toggle(button: HTMLButtonElement) {
    if (anchor) return setAnchor(null);
    const rect = button.getBoundingClientRect();
    setAnchor({ x: rect.left, y: rect.top - 4, width: rect.width, height: 0 });
  }

  return (
    <div className="ap-chip-holder">
      <button
        data-model-picker
        className={`ap-model-chip${anchor ? " ap-model-chip-on" : ""}`}
        onClick={(event) => toggle(event.currentTarget)}
        aria-expanded={anchor !== null}
      >
        <span className="ap-model-chip-text">{name}</span>
        {variant && <span className="ap-model-chip-variant">{variant}</span>}
        <HugeiconsIcon icon={ArrowDown01Icon} size={12} strokeWidth={2} />
      </button>
      {anchor && <ModelPicker anchor={anchor} close={() => setAnchor(null)} />}
    </div>
  );
}
