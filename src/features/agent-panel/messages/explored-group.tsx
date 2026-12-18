import type { ToolCard } from "../model/agent-types";
import { ToolStep } from "../tool-step/tool-step";

interface ExploredGroupProps {
  label: string;
  tools: ToolCard[];
  running: boolean;
}

export function ExploredGroup({ label, tools, running }: ExploredGroupProps) {
  return (
    <div className={`ap-explored${running ? " ap-explored-busy" : ""}`}>
      <div className="ap-explored-label">{label}</div>
      <div className="ap-explored-list">
        {tools.map((tool) => (
          <ToolStep key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
}
