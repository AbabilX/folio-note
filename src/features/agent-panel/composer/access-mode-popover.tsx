import { useEffect } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { PencilEdit01Icon, SquareLock01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { firstOption } from "../model/options";
import { applyOption, toggleWrites } from "../model/session-actions";

interface AccessModePopoverProps {
  anchor: PopupAnchor;
  close: () => void;
}

export function AccessModePopover({ anchor, close }: AccessModePopoverProps) {
  const allowWrites = useAgentPrefsStore((state) => state.allowWrites);
  const session = useAgentStore((state) => state.session);
  const mode = firstOption(session, "mode");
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

  function pickWrites(allow: boolean) {
    void toggleWrites(allow);
  }

  function pickMode(optionId: string, valueId: string) {
    const auto = valueId === "acceptEdits" || valueId === "accept-edits" || valueId === "auto" || valueId === "autoEdit";
    if (auto && !allowWrites) void toggleWrites(true);
    void applyOption(optionId, valueId);
  }

  return createPortal(
    <div className="ap-access-popover" data-access-popover ref={popupRef} style={hiddenStyle} role="menu" aria-label="Notes access and agent mode">
      <div className="ap-access-heading">Notes access</div>
      <button type="button" role="menuitemradio" aria-checked={!allowWrites} className="ap-access-item" onClick={() => pickWrites(false)}>
        <HugeiconsIcon className="ap-access-icon" icon={SquareLock01Icon} size={14} strokeWidth={1.8} />
        <span className="ap-access-copy">
          <span className="ap-access-name">Read only</span>
          <span className="ap-access-desc">Read and search notes; edits blocked</span>
        </span>
        {!allowWrites && <HugeiconsIcon className="ap-access-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
      </button>
      <button type="button" role="menuitemradio" aria-checked={allowWrites} className="ap-access-item" onClick={() => pickWrites(true)}>
        <HugeiconsIcon className="ap-access-icon" icon={PencilEdit01Icon} size={14} strokeWidth={1.8} />
        <span className="ap-access-copy">
          <span className="ap-access-name">Read &amp; Write</span>
          <span className="ap-access-desc">Create, edit, rename, move &amp; trash notes</span>
        </span>
        {allowWrites && <HugeiconsIcon className="ap-access-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
      </button>
      {mode && mode.values.length > 0 && (
        <>
          <div className="ap-access-divider" />
          <div className="ap-access-heading">{mode.name}</div>
          {mode.values.map((value) => (
            <button
              key={value.id}
              type="button"
              role="menuitemradio"
              aria-checked={value.id === mode.current}
              className="ap-access-item"
              onClick={() => pickMode(mode.id, value.id)}
            >
              <span className="ap-access-copy">
                <span className="ap-access-name">{value.name}</span>
                {value.description && <span className="ap-access-desc">{value.description}</span>}
              </span>
              {value.id === mode.current && <HugeiconsIcon className="ap-access-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
            </button>
          ))}
        </>
      )}
    </div>,
    document.body,
  );
}
