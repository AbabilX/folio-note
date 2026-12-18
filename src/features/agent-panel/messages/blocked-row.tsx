import { HugeiconsIcon } from "@hugeicons/react";
import { SquareLock01Icon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../../stores/tree-store";
import type { ToolCard } from "../model/agent-types";
import { toolLabel } from "../model/steps";

export function BlockedRow({ tool }: { tool: ToolCard }) {
  const nodes = useTreeStore((state) => state.nodes);
  const label = toolLabel(tool, (id) => nodes.find((node) => node.id === id)?.title);

  return (
    <div className="ap-blocked" title={label}>
      <HugeiconsIcon icon={SquareLock01Icon} size={13} strokeWidth={1.8} />
      <span>Blocked: writing is off — turn on in the model menu</span>
    </div>
  );
}
