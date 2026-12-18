import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUp02Icon, Attachment01Icon, StopIcon } from "@hugeicons/core-free-icons";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useTreeStore } from "../../../stores/tree-store";
import { ContextChips } from "../context-chips/context-chips";
import { attachNode } from "../context-chips/attach-node";
import { ModelChip } from "../model-picker/model-chip";
import { cancelTurn, sendMessage } from "../model/send-message";
import { AccessModeChip } from "./access-mode-chip";
import { ContextRing } from "./context-ring";
import { PagePicker } from "./page-picker";
import { useMentionPicker } from "./use-mention-picker";
import "./composer.css";

export function Composer() {
  const [text, setText] = useState("");
  const running = useAgentStore((state) => state.running);
  const selectedId = useTreeStore((state) => state.selectedId);
  const focusTick = useAgentContextStore((state) => state.focusTick);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useMentionPicker(text, setText);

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
    if (running || !text.trim()) return;
    void sendMessage(text);
    setText("");
  }

  return (
    <div className="ap-composer">
      {picker.open && <PagePicker pages={picker.pages} activeIndex={picker.activeIndex} choose={picker.choose} />}
      <div className="ap-field">
        <ContextChips />
        <textarea
          ref={field}
          rows={1}
          value={text}
          placeholder="Ask your agent… @ to add a page"
          onChange={(event) => {
            setText(event.target.value);
            picker.track(event.target.value, event.target.selectionStart);
          }}
          onKeyDown={(event) => {
            if (picker.onKeyDown(event)) return;
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="ap-field-bar">
          <ModelChip />
          <div className="ap-field-right">
            <ContextRing />
            <button
              type="button"
              className="ap-icon-button"
              title="Attach the open page"
              aria-label="Attach the open page"
              disabled={selectedId === null}
              onClick={() => selectedId !== null && attachNode(selectedId)}
            >
              <HugeiconsIcon icon={Attachment01Icon} size={15} strokeWidth={1.8} />
            </button>
            <AccessModeChip />
            {running ? (
              <button type="button" className="ap-send ap-send-stop" title="Cancel" aria-label="Cancel" onClick={cancelTurn}>
                <HugeiconsIcon icon={StopIcon} size={14} strokeWidth={2} />
              </button>
            ) : (
              <button type="button" className="ap-send" title="Send" aria-label="Send" disabled={!text.trim()} onClick={send}>
                <HugeiconsIcon icon={ArrowUp02Icon} size={16} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
