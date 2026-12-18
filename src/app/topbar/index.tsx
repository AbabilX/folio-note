import { HugeiconsIcon } from "@hugeicons/react";
import { SidebarLeftIcon, SidebarRightIcon } from "@hugeicons/core-free-icons";
import { SplitToggleButton, useSplitHeader } from "../../features/split-view";
import { useShortcutLabel } from "../../lib/shortcuts/use-shortcut-label";
import { useLayoutStore } from "../../stores/layout-store";
import "./topbar.css";

export function SidebarToggleWhenHidden() {
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const toggle = useLayoutStore((state) => state.toggle);
  const sidebarKeys = useShortcutLabel("toggle-sidebar");
  if (leftOpen) return null;

  return (
    <button className="topbar-button" title={withHint("Show sidebar", sidebarKeys)} onClick={() => toggle("left")}>
      <HugeiconsIcon icon={SidebarLeftIcon} size={16} strokeWidth={1.6} />
    </button>
  );
}

export function PanelToggles() {
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const toggle = useLayoutStore((state) => state.toggle);
  const agentKeys = useShortcutLabel("toggle-agent-panel");

  return (
    <span className="topbar-toggles">
      <span className="topbar-line" />
      <SplitToggleButton className="topbar-button" />
      <button
        className={`topbar-button ${rightOpen ? "topbar-button-on" : ""}`}
        title={withHint(rightOpen ? "Hide agent" : "Show agent", agentKeys)}
        onClick={() => toggle("right")}
      >
        <HugeiconsIcon icon={SidebarRightIcon} size={16} strokeWidth={1.6} />
      </button>
    </span>
  );
}

export function EmptyHeader() {
  const { split } = useSplitHeader();
  if (split) return null;

  return (
    <div className="topbar" data-tauri-drag-region>
      <SidebarToggleWhenHidden />
      <div className="topbar-space" data-tauri-drag-region />
      <PanelToggles />
    </div>
  );
}

function withHint(text: string, hint?: string) {
  return hint ? `${text} (${hint})` : text;
}
