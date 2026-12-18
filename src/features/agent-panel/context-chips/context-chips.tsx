import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { contextChipLabel, contextKey } from "../model/selection-context";

export function ContextChips() {
  const pages = useAgentContextStore((state) => state.pages);
  const detach = useAgentContextStore((state) => state.detach);
  if (pages.length === 0) return null;

  return (
    <div className="ap-chips">
      {pages.map((page) => {
        const key = contextKey(page);
        const label = contextChipLabel(page);
        return (
          <span key={key} className="ap-chip" title={page.excerpt || label}>
            <HugeiconsIcon icon={page.kind === "file" ? File01Icon : Note01Icon} size={13} strokeWidth={1.7} />
            <span className="ap-chip-title">{label}</span>
            <button type="button" title="Remove" aria-label="Remove" onClick={() => detach(key)}>
              <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
            </button>
          </span>
        );
      })}
    </div>
  );
}
