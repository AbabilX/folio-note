import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../stores/agent-context-store";

export function AttachedPages() {
  const pages = useAgentContextStore((state) => state.pages);
  const detach = useAgentContextStore((state) => state.detach);
  if (pages.length === 0) return null;

  return (
    <div className="agent-panel-context">
      {pages.map((page) => (
        <span key={page.id} className="agent-panel-chip">
          <HugeiconsIcon icon={Note01Icon} size={13} strokeWidth={1.7} />
          <span className="agent-panel-chip-title">Page attached: {page.title || "Untitled"}</span>
          <button title="Remove" onClick={() => detach(page.id)}>
            <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={1.8} />
          </button>
        </span>
      ))}
    </div>
  );
}
