import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Folder01Icon, Globe02Icon, Target01Icon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../lib/popup-position/use-popup-position";
import type { PopupAnchor } from "../../lib/popup-position/place-popup";
import { useFileMapStore, type FocusDepth } from "../../stores/file-map-store";

interface MapFilterPopoverProps {
  anchor: PopupAnchor;
  spaceName: string;
  hasMultipleSpaces: boolean;
  activeFocusId: number | null;
  focusCandidateId: number | null;
  onFocusCandidate: (id: number, depth: FocusDepth) => void;
  onClose: () => void;
}

export function MapFilterPopover({
  anchor,
  spaceName,
  hasMultipleSpaces,
  activeFocusId,
  focusCandidateId,
  onFocusCandidate,
  onClose,
}: MapFilterPopoverProps) {
  const scope = useFileMapStore((state) => state.scope);
  const showFolders = useFileMapStore((state) => state.showFolders);
  const showFiles = useFileMapStore((state) => state.showFiles);
  const hideOrphans = useFileMapStore((state) => state.hideOrphans);
  const focusDepth = useFileMapStore((state) => state.focusDepth);
  const setScope = useFileMapStore((state) => state.setScope);
  const toggleFolders = useFileMapStore((state) => state.toggleFolders);
  const toggleFiles = useFileMapStore((state) => state.toggleFiles);
  const toggleOrphans = useFileMapStore((state) => state.toggleOrphans);
  const setFocusDepth = useFileMapStore((state) => state.setFocusDepth);
  const clearFocus = useFileMapStore((state) => state.clearFocus);
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { preferred: "above" });

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [onClose, popupRef]);

  return (
    <div ref={popupRef} className="fm-popover" style={hiddenStyle} role="dialog" aria-label="Map filters">
      {hasMultipleSpaces && (
        <div className="fm-pop-section">
          <span className="fm-pop-label">
            <HugeiconsIcon icon={Globe02Icon} size={13} strokeWidth={1.7} />
            Scope
          </span>
          <div className="fm-seg">
            <button className={`fm-seg-btn${scope === "space" ? " fm-seg-on" : ""}`} onClick={() => setScope("space")}>
              {spaceName}
            </button>
            <button className={`fm-seg-btn${scope === "all" ? " fm-seg-on" : ""}`} onClick={() => setScope("all")}>
              All spaces
            </button>
          </div>
        </div>
      )}

      <div className="fm-pop-section">
        <span className="fm-pop-label">
          <HugeiconsIcon icon={Folder01Icon} size={13} strokeWidth={1.7} />
          Display
        </span>
        <ToggleRow label="Folders & hierarchy" checked={showFolders} onToggle={toggleFolders} />
        <ToggleRow label="Attached files" checked={showFiles} onToggle={toggleFiles} />
        <ToggleRow label="Hide unlinked items" checked={hideOrphans} onToggle={toggleOrphans} />
      </div>

      <div className="fm-pop-section">
        <span className="fm-pop-label">
          <HugeiconsIcon icon={Target01Icon} size={13} strokeWidth={1.7} />
          Local focus
        </span>
        {activeFocusId !== null ? (
          <div className="fm-focus-row">
            <div className="fm-seg">
              <button className={`fm-seg-btn${focusDepth === 1 ? " fm-seg-on" : ""}`} onClick={() => setFocusDepth(1)}>
                1 hop
              </button>
              <button className={`fm-seg-btn${focusDepth === 2 ? " fm-seg-on" : ""}`} onClick={() => setFocusDepth(2)}>
                2 hops
              </button>
            </div>
            <button className="fm-pop-link" onClick={clearFocus}>
              Show all
            </button>
          </div>
        ) : (
          <button
            className="fm-pop-action"
            disabled={focusCandidateId === null}
            onClick={() => {
              if (focusCandidateId !== null) {
                onFocusCandidate(focusCandidateId, focusDepth);
                onClose();
              }
            }}
          >
            {focusCandidateId !== null ? "Focus around open note" : "Shift+click any dot to focus"}
          </button>
        )}
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <button className="fm-switch-row" role="switch" aria-checked={checked} onClick={onToggle}>
      <span>{label}</span>
      <span className={`fm-switch${checked ? " fm-switch-on" : ""}`} aria-hidden="true" />
    </button>
  );
}
