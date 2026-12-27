import { type ClipboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight02Icon, StopIcon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useAgentAttachmentsStore } from "../../../stores/agent-attachments-store";
import { addFiles, addPastedText, clipboardFiles } from "../attachments/add-attachments";
import { AttachmentChips } from "../attachments/attachment-chips";
import { ContextChips } from "../context-chips/context-chips";
import { ACCEPTED_FILES, isLargePaste } from "../model/attachments";
import { ModelChip } from "../model-picker/model-chip";
import { cancelTurn, sendMessage } from "../model/send-message";
import { PlanLine } from "../setup/chatgpt";
import { AccessModeChip } from "./access-mode-chip";
import { CommandPicker } from "./command-picker";
import { ContextRing } from "./context-ring";
import { PagePicker } from "./page-picker";
import { useCommandPicker } from "./use-command-picker";
import { useMentionPicker } from "./use-mention-picker";
import "./composer.css";

export function Composer() {
  const [text, setText] = useState("");
  const running = useAgentStore((state) => state.running);
  const hasAttachments = useAgentAttachmentsStore((state) => state.items.length > 0);
  const focusTick = useAgentContextStore((state) => state.focusTick);
  const field = useRef<HTMLTextAreaElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const canSend = text.trim().length > 0 || hasAttachments;
  const picker = useMentionPicker(text, setText);
  const commands = useCommandPicker(text, setText);

  useEffect(() => {
    if (focusTick === 0) return;
    const frame = requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [focusTick]);

  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  }, [text]);

  function send() {
    if (running || !canSend) return;
    if (sendMessage(text)) setText("");
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = clipboardFiles(event.clipboardData);
    if (files.length > 0) {
      event.preventDefault();
      void addFiles(files);
      return;
    }
    const pasted = event.clipboardData.getData("text/plain");
    if (!isLargePaste(pasted)) return;
    event.preventDefault();
    addPastedText(pasted);
  }

  return (
    <div className="ap-composer">
      {commands.open && <CommandPicker commands={commands.commands} activeIndex={commands.activeIndex} choose={commands.choose} />}
      {picker.open && <PagePicker pages={picker.pages} activeIndex={picker.activeIndex} choose={picker.choose} />}
      <div className="ap-field">
        <ContextChips />
        <AttachmentChips />
        <textarea
          ref={field}
          rows={1}
          value={text}
          placeholder="Ask your agent… @ to add a page, / for commands"
          onPaste={onPaste}
          onChange={(event) => {
            setText(event.target.value);
            picker.track(event.target.value, event.target.selectionStart);
            commands.track();
          }}
          onKeyDown={(event) => {
            if (commands.onKeyDown(event) || picker.onKeyDown(event)) return;
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="ap-field-bar">
          <div className="ap-field-left">
            <input
              ref={filePicker}
              type="file"
              accept={ACCEPTED_FILES}
              multiple
              hidden
              onChange={(event) => {
                void addFiles(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
            <button
              type="button"
              className="ap-bar-btn"
              title="Attach images or PDFs"
              aria-label="Attach images or PDFs"
              onClick={() => filePicker.current?.click()}
            >
              <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.8} />
            </button>
            <ModelChip />
          </div>
          <div className="ap-field-right">
            <ContextRing />
            <AccessModeChip />
            {running ? (
              <button type="button" className="ap-send ap-send-stop" title="Cancel" aria-label="Cancel" onClick={cancelTurn}>
                <HugeiconsIcon icon={StopIcon} size={13} strokeWidth={2} />
              </button>
            ) : (
              <button type="button" className="ap-send" title="Send" aria-label="Send" disabled={!canSend} onClick={send}>
                <HugeiconsIcon icon={ArrowRight02Icon} size={16} strokeWidth={2.1} />
              </button>
            )}
          </div>
        </div>
      </div>
      <PlanLine />
    </div>
  );
}
