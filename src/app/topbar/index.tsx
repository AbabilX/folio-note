import { HugeiconsIcon } from "@hugeicons/react";
import { SidebarLeftIcon, SidebarRightIcon } from "@hugeicons/core-free-icons";
import { SettingsGearIcon, openSettings } from "../../features/settings";
import { SplitToggleButton } from "../../features/split-view";
import { useLayoutStore } from "../../stores/layout-store";
import "./topbar.css";

export function Topbar() {
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const toggle = useLayoutStore((state) => state.toggle);

  return (
    <div className={`topbar ${leftOpen ? "" : "topbar-left-closed"}`} data-tauri-drag-region>
      <button
        className={`topbar-button ${leftOpen ? "topbar-button-on" : ""}`}
        title={leftOpen ? "Hide sidebar (⌘B)" : "Show sidebar (⌘B)"}
        onClick={() => toggle("left")}
      >
        <PanelIcon side="left" />
      </button>
      <div className="topbar-space" data-tauri-drag-region />
      <SplitToggleButton className="topbar-button" />
      <button className="topbar-button" title="Settings (⌘,)" onClick={openSettings}>
        <SettingsGearIcon />
      </button>
      <button
        className={`topbar-button ${rightOpen ? "topbar-button-on" : ""}`}
        title={rightOpen ? "Hide agent (⌘L)" : "Show agent (⌘L)"}
        onClick={() => toggle("right")}
      >
        <PanelIcon side="right" />
      </button>
    </div>
  );
}

function PanelIcon({ side }: { side: "left" | "right" }) {
  return <HugeiconsIcon icon={side === "left" ? SidebarLeftIcon : SidebarRightIcon} size={16} strokeWidth={1.6} />;
}
