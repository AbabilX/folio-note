import type { RefObject } from "react";
import { ModelBrandIcon } from "./model-brand-icon";
import type { AgentRow, Placed } from "./picker-sections";

interface AgentRowsProps {
  agents: Placed<AgentRow>[];
  active: number;
  rowRefs: RefObject<Record<number, HTMLElement | null>>;
  hover: (index: number) => void;
  chooseAgent: (row: AgentRow) => void;
}

export function AgentRows({ agents, active, rowRefs, hover, chooseAgent }: AgentRowsProps) {
  if (agents.length === 0) return null;
  return (
    <div className="mp-agents" role="group" aria-label="Agents">
      <div className="mp-header">Agents</div>
      {agents.map(({ row, index }) => (
        <button
          key={row.key}
          type="button"
          ref={(element) => { rowRefs.current[index] = element; }}
          role="menuitem"
          className={`mp-row${index === active ? " mp-row-on" : ""}`}
          onPointerMove={() => hover(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => chooseAgent(row)}
        >
          <ModelBrandIcon brand={row.brand} size={15} />
          <span className="mp-row-copy">
            <span className="mp-row-label">{row.name}</span>
            {row.note && <span className="mp-row-variant">{row.note}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
