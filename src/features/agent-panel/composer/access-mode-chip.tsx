import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, PencilEdit01Icon, SquareLock01Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { accessChipModel } from "../model/access-mode";
import { AccessModePopover } from "./access-mode-popover";
import "./access-mode.css";

export function AccessModeChip() {
  const allowWrites = useAgentPrefsStore((state) => state.allowWrites);
  const session = useAgentStore((state) => state.session);
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const model = accessChipModel(session, allowWrites);

  function toggle(button: HTMLButtonElement) {
    if (anchor) return setAnchor(null);
    const rect = button.getBoundingClientRect();
    setAnchor({ x: rect.left, y: rect.top - 4, width: rect.width, height: 0 });
  }

  return (
    <div className="ap-access-holder">
      <button
        type="button"
        data-access-popover
        className={`ap-access-chip${model.canWrite ? " ap-access-chip-write" : ""}${anchor ? " ap-access-chip-on" : ""}`}
        aria-expanded={anchor !== null}
        title={model.modeName ? `${model.label} (${model.modeName})` : model.label}
        onClick={(event) => toggle(event.currentTarget)}
      >
        <HugeiconsIcon icon={model.canWrite ? PencilEdit01Icon : SquareLock01Icon} size={12} strokeWidth={1.9} />
        <span className="ap-access-chip-label">{model.label}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={11} strokeWidth={2} />
      </button>
      {anchor && <AccessModePopover anchor={anchor} close={() => setAnchor(null)} />}
    </div>
  );
}
