import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, File01Icon, Pdf01Icon, TextIcon } from "@hugeicons/core-free-icons";
import { useAgentAttachmentsStore } from "../../../stores/agent-attachments-store";
import { useAgentStore } from "../../../stores/agent-store";
import { formatSize, sendProblem, type PromptAttachment } from "../model/attachments";
import { PastedTextPreview } from "./pasted-text-preview";
import "./attachments.css";

function chipDetail(item: PromptAttachment): string {
  if (item.kind === "text") return `${item.lines ?? 0} lines`;
  return formatSize(item.size);
}

function ChipIcon({ item }: { item: PromptAttachment }) {
  if (item.thumbnail) return <img className="ap-attach-thumb" src={item.thumbnail} alt="" />;
  const icon = item.kind === "pdf" ? Pdf01Icon : item.kind === "text" ? TextIcon : File01Icon;
  return <HugeiconsIcon icon={icon} size={14} strokeWidth={1.7} />;
}

interface ChipProps {
  item: PromptAttachment;
  problem: string | null;
  onOpen: () => void;
}

function AttachmentChip({ item, problem, onOpen }: ChipProps) {
  const remove = useAgentAttachmentsStore((state) => state.remove);
  const label = item.kind === "text" ? "Pasted text" : item.name;
  return (
    <span className={`ap-attach-chip${problem ? " ap-attach-unsupported" : ""}`} title={problem ?? item.name}>
      <button type="button" className="ap-attach-open" disabled={item.kind !== "text"} onClick={onOpen}>
        <ChipIcon item={item} />
        <span className="ap-attach-name">{label}</span>
        <span className="ap-attach-detail">{chipDetail(item)}</span>
      </button>
      <button type="button" className="ap-attach-remove" title="Remove" aria-label={`Remove ${label}`} onClick={() => remove(item.id)}>
        <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
      </button>
    </span>
  );
}

export function AttachmentChips() {
  const items = useAgentAttachmentsStore((state) => state.items);
  const session = useAgentStore((state) => state.session);
  const [openId, setOpenId] = useState<string | null>(null);
  if (items.length === 0) return null;
  const opened = items.find((item) => item.id === openId);

  return (
    <>
      {opened && <PastedTextPreview text={opened.data} lines={opened.lines ?? 0} onClose={() => setOpenId(null)} />}
      <div className="ap-attach-row">
        {items.map((item) => (
          <AttachmentChip key={item.id} item={item} problem={session ? sendProblem([item], session.prompt_support) : null} onOpen={() => setOpenId(item.id)} />
        ))}
      </div>
    </>
  );
}
