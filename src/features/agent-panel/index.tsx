import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, SparklesIcon } from "@hugeicons/core-free-icons";
import { useLayoutStore } from "../../stores/layout-store";
import { AttachedPages } from "./attached-pages";
import "./agent-panel.css";

export function AgentPanel() {
  const toggle = useLayoutStore((state) => state.toggle);

  return (
    <aside className="agent-panel">
      <header className="agent-panel-head">
        <span className="agent-panel-title">Agent</span>
        <button className="agent-panel-close" title="Hide (⌘L)" onClick={() => toggle("right")}>
          <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.8} />
        </button>
      </header>
      <AttachedPages />
      <div className="agent-panel-empty">
        <div className="agent-panel-mark">
          <HugeiconsIcon icon={SparklesIcon} size={26} strokeWidth={1.5} />
        </div>
        <p className="agent-panel-lead">Your agent works here soon.</p>
        <p>Connect Claude Code or any MCP agent, or add your own AI model. Drag pages and files here to give it context.</p>
      </div>
    </aside>
  );
}
