import { useState, type KeyboardEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { resendEdited } from "../model/edit-message";
import { removedChangedNotes } from "../model/rewind";
import { contextChipLabel, contextKey } from "../model/selection-context";
import type { ContextItem, UserMessage } from "../model/types";
import { RewindNotice } from "./rewind-notice";
import { LiquidFill } from "../../../components/liquid-fill";

function ContextChip({ item, onRemove }: { item: ContextItem; onRemove: () => void }) {
  const label = contextChipLabel(item);
  return (
    <span className="ap-user-context-item" title={item.excerpt || label}>
      <span>{label}</span>
      <button type="button" className="ap-edit-chip-remove" aria-label={`Remove ${label}`} onClick={onRemove}>
        <HugeiconsIcon icon={Cancel01Icon} size={10} strokeWidth={2} />
      </button>
    </span>
  );
}

export function UserMessageEditor({ message, onClose }: { message: UserMessage; onClose: () => void }) {
  const [text, setText] = useState(message.text);
  const [context, setContext] = useState(message.context);
  const [sending, setSending] = useState(false);
  const busy = useAgentStore((state) => state.running || state.starting);
  const changedNotes = useAgentStore((state) => removedChangedNotes(state.thread.messages, message.id));
  const canSend = !sending && !busy && text.trim().length > 0;

  async function send() {
    if (!canSend) return;
    setSending(true);
    const sent = await resendEdited(message.id, text, context);
    if (sent) onClose();
    else setSending(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const rows = Math.min(12, Math.max(3, text.split("\n").length));
  return (
    <div className="ap-user ap-user-editing">
      <div className="ap-user-card ap-edit-card">
        {context.length > 0 && (
          <div className="ap-user-context">
            {context.map((item) => (
              <ContextChip key={contextKey(item)} item={item} onRemove={() => setContext(context.filter((other) => other !== item))} />
            ))}
          </div>
        )}
        <textarea
          className="ap-edit-input"
          aria-label="Edit message"
          autoFocus
          rows={rows}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
        />
        {message.attachments && message.attachments.length > 0 && <p className="ap-edit-hint">Attached files are not sent again.</p>}
        <div className="ap-edit-buttons">
          <button type="button" className="ap-edit-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="ap-edit-btn ap-edit-btn-primary" disabled={!canSend} onClick={() => void send()}>
            {sending ? <><LiquidFill size="xs" label="Sending" /> Sending…</> : "Send"}
          </button>
        </div>
      </div>
      {changedNotes && <RewindNotice withReview />}
    </div>
  );
}
