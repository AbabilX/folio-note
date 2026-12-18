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
  const lineX = side === "left" ? 6 : 10;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
      <rect x="1.5" y="2.5" width="13" height="11" rx="2.5" />
      <line x1={lineX} y1="2.5" x2={lineX} y2="13.5" />
    </svg>
  );
}
