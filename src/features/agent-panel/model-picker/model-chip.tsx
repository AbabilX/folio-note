import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { chipLabel, modelFor } from "../model/agents";
import { useDismiss } from "../shared/use-dismiss";
import { ModelPicker } from "./model-picker";

export function ModelChip() {
  const agent = useAgentPrefsStore((state) => state.agent);
  const models = useAgentPrefsStore((state) => state.models);
  const allowWrites = useAgentPrefsStore((state) => state.allowWrites);
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  useDismiss(holder, open, () => setOpen(false));

  return (
    <div className="ap-chip-holder" ref={holder}>
      <button className={`ap-model-chip${open ? " ap-model-chip-on" : ""}`} onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="ap-model-chip-text">{chipLabel(agent, modelFor(agent, models))}</span>
        {!allowWrites && <span className="ap-model-chip-tag">Read only</span>}
        <HugeiconsIcon icon={ArrowDown01Icon} size={12} strokeWidth={2} />
      </button>
      {open && <ModelPicker close={() => setOpen(false)} />}
    </div>
  );
}
