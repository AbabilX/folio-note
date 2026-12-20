import { PencilEdit01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { copyText } from "../model/rewind";
import type { UserMessage } from "../model/types";
import { IconButton } from "../shared/icon-button";
import { CopyButton } from "./copy-button";

export function UserMessageActions({ message, onEdit }: { message: UserMessage; onEdit: () => void }) {
  const busy = useAgentStore((state) => state.running || state.starting);
  const text = copyText(message);
  return (
    <div className="ap-user-actions">
      {text && <CopyButton text={text} />}
      <IconButton icon={PencilEdit01Icon} title={busy ? "Wait for the agent to finish to edit" : "Edit"} disabled={busy} onClick={onEdit} />
    </div>
  );
}
