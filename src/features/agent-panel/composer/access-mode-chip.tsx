import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ArrowDown01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { accessChip, shownAccessMode } from "../model/access-mode";
import type { AccessMode } from "../model/agent-types";
import { needsBypassConfirm, rememberBypassConfirmed } from "../model/bypass-confirm";
import { chooseAccessMode } from "../model/session-actions";
import { AccessModePopover } from "./access-mode-popover";
import { BypassConfirm } from "./bypass-confirm";
import "./access-mode.css";

export function AccessModeChip() {
  const session = useAgentStore((state) => state.session);
  const threadMode = useAgentStore((state) => state.thread.access_mode);
  const defaultMode = useAgentPrefsStore((state) => state.accessMode);
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const [askingBypass, setAskingBypass] = useState(false);
  const mode = shownAccessMode(session, threadMode, defaultMode);
  const chip = accessChip(mode);

  function toggle(button: HTMLButtonElement) {
    if (anchor) return setAnchor(null);
    const rect = button.getBoundingClientRect();
    setAnchor({ x: rect.left, y: rect.top - 4, width: rect.width, height: 0 });
  }

  function pick(next: AccessMode) {
    setAnchor(null);
    if (needsBypassConfirm(next)) return setAskingBypass(true);
    void chooseAccessMode(next);
  }

  function confirmBypass() {
    rememberBypassConfirmed();
    setAskingBypass(false);
    void chooseAccessMode("bypass");
  }

  return (
    <div className="ap-access-holder">
      <button
        type="button"
        data-access-popover
        className={`ap-access-chip${chip.warning ? " ap-access-chip-warning" : ""}${anchor ? " ap-access-chip-on" : ""}`}
        aria-expanded={anchor !== null}
        title={`Permissions: ${chip.label}`}
        onClick={(event) => toggle(event.currentTarget)}
      >
        <HugeiconsIcon icon={chip.warning ? Alert02Icon : Shield01Icon} size={12} strokeWidth={1.9} />
        <span className="ap-access-chip-label">{chip.label}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={11} strokeWidth={2} />
      </button>
      {anchor && <AccessModePopover anchor={anchor} mode={mode} onPick={pick} close={() => setAnchor(null)} />}
      <BypassConfirm open={askingBypass} onCancel={() => setAskingBypass(false)} onConfirm={confirmBypass} />
    </div>
  );
}
