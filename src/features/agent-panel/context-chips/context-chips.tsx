import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, File01Icon, Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useTreeStore } from "../../../stores/tree-store";
import { autoContextItems } from "../model/auto-mentions";
import { contextChipLabel, contextKey } from "../model/selection-context";
import type { ContextItem } from "../model/types";

interface ChipProps {
  page: ContextItem;
  automatic: boolean;
  onRemove: () => void;
}

function chipIcon(kind?: string) {
  if (kind === "folder") return Folder01Icon;
  if (kind === "file") return File01Icon;
  return Note01Icon;
}

function ContextChip({ page, automatic, onRemove }: ChipProps) {
  const label = contextChipLabel(page);
  const hint = automatic ? `${label} (open page)` : page.excerpt || label;
  return (
    <span className={`ap-chip${automatic ? " ap-chip-auto" : ""}`} title={hint}>
      <HugeiconsIcon icon={chipIcon(page.kind)} size={13} strokeWidth={1.7} />
      <span className="ap-chip-title">{label}</span>
      <button type="button" title="Remove" aria-label="Remove" onClick={onRemove}>
        <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
      </button>
    </span>
  );
}

export function ContextChips() {
  const pages = useAgentContextStore((state) => state.pages);
  const autoIds = useAgentContextStore((state) => state.autoIds);
  const detach = useAgentContextStore((state) => state.detach);
  const dismissAuto = useAgentContextStore((state) => state.dismissAuto);
  const nodes = useTreeStore((state) => state.nodes);
  const autoPages = autoContextItems(autoIds, nodes);
  if (pages.length === 0 && autoPages.length === 0) return null;

  return (
    <div className="ap-chips">
      {autoPages.map((page) => (
        <ContextChip key={`auto:${page.id}`} page={page} automatic onRemove={() => dismissAuto(page.id)} />
      ))}
      {pages.map((page) => {
        const key = contextKey(page);
        return <ContextChip key={key} page={page} automatic={false} onRemove={() => detach(key)} />;
      })}
    </div>
  );
}
