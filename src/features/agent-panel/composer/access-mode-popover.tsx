import { useEffect } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useAgentStore } from "../../../stores/agent-store";
import { accessRows } from "../model/access-mode";
import type { AccessMode } from "../model/agent-types";
import { AlwaysAllowedSection } from "./always-allowed-section";

interface AccessModePopoverProps {
  anchor: PopupAnchor;
  mode: AccessMode;
  onPick: (mode: AccessMode) => void;
  close: () => void;
}

export function AccessModePopover({ anchor, mode, onPick, close }: AccessModePopoverProps) {
  const session = useAgentStore((state) => state.session);
  const agents = useAgentStore((state) => state.agents);
  const agentName = agents.find((agent) => agent.id === session?.agent)?.name ?? "this agent";
  const rows = accessRows(session, mode, agentName);
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "above", maxHeightLimit: 360 });

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!(event.target as Element).closest("[data-access-popover]")) close();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [close]);

  return createPortal(
    <div className="ap-access-popover" data-access-popover ref={popupRef} style={hiddenStyle} role="menu" aria-label="Permissions">
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          role="menuitemradio"
          aria-checked={row.checked}
          disabled={row.disabled}
          className={`ap-access-item${row.id === "bypass" ? " ap-access-item-warning" : ""}`}
          onClick={() => onPick(row.id)}
        >
          <span className="ap-access-copy">
            <span className="ap-access-name">{row.name}</span>
            <span className="ap-access-desc">{row.disabled ? row.note : row.description}</span>
          </span>
          {row.checked && <HugeiconsIcon className="ap-access-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
        </button>
      ))}
      <AlwaysAllowedSection />
    </div>,
    document.body,
  );
}
