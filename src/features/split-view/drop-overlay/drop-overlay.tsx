import { HugeiconsIcon } from "@hugeicons/react";
import { LayoutRightIcon, Note01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { DropTarget } from "./use-content-drop";
import "./drop-overlay.css";

function Zone({ icon, label, hint, active }: { icon: IconSvgElement; label: string; hint: string; active: boolean }) {
  return (
    <div className={`sv-drop-zone${active ? " sv-drop-zone-active" : ""}`}>
      <HugeiconsIcon icon={icon} size={22} strokeWidth={1.6} />
      <span className="sv-drop-label">{label}</span>
      <span className="sv-drop-hint">{hint}</span>
    </div>
  );
}

export function DropOverlay({ target }: { target: DropTarget }) {
  const isPage = target.tab.kind === "page";

  return (
    <div className="sv-drop" aria-hidden>
      {isPage && <Zone icon={Note01Icon} label="Open here" hint="Replace the main page" active={target.zone === "main"} />}
      <Zone icon={LayoutRightIcon} label="Open beside" hint="Add a tab on the right" active={target.zone === "side"} />
    </div>
  );
}
