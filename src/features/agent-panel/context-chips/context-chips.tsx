import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../../stores/agent-context-store";

export function ContextChips() {
  const pages = useAgentContextStore((state) => state.pages);
  const detach = useAgentContextStore((state) => state.detach);
  if (pages.length === 0) return null;

  return (
    <div className="ap-chips">
      {pages.map((page) => (
        <span key={page.id} className="ap-chip">
          <HugeiconsIcon icon={page.kind === "file" ? File01Icon : Note01Icon} size={13} strokeWidth={1.7} />
          <span className="ap-chip-title">{page.title || "Untitled"}</span>
          <button title="Remove" aria-label="Remove" onClick={() => detach(page.id)}>
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        </span>
      ))}
    </div>
  );
}
