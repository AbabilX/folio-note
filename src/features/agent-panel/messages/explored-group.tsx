import { useState } from "react";
import type { ToolCard } from "../model/agent-types";
import { ToolStep } from "../tool-step/tool-step";

interface ExploredGroupProps {
  label: string;
  tools: ToolCard[];
  running: boolean;
}

export function ExploredGroup({ label, tools, running }: ExploredGroupProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`ap-explored${running ? " ap-explored-busy" : ""}`}>
      <button type="button" className="ap-explored-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{label}</span>
      </button>
      {open && (
        <div className="ap-explored-list">
          {tools.map((tool) => (
            <ToolStep key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
