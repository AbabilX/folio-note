import { HugeiconsIcon } from "@hugeicons/react";
import { AiMagicIcon, ArrowUp02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { QUICK_ACTIONS } from "./model/edit-prompt";

export function PromptRow({ onSubmit }: { onSubmit: (instruction: string) => void }) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  function send() {
    if (text.trim()) onSubmit(text.trim());
  }

  return (
    <>
      <div className="inline-edit-input-row">
        <HugeiconsIcon icon={AiMagicIcon} size={16} strokeWidth={1.8} className="inline-edit-spark" />
        <input
          ref={inputRef}
          className="inline-edit-input"
          placeholder="Ask AI to edit… (e.g. make it friendlier)"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) send();
          }}
        />
        <button type="button" className="inline-edit-send" aria-label="Run" disabled={!text.trim()} onClick={send}>
          <HugeiconsIcon icon={ArrowUp02Icon} size={15} strokeWidth={2} />
        </button>
      </div>
      <div className="inline-edit-chips">
        {QUICK_ACTIONS.map((action) => (
          <button key={action.label} type="button" className="inline-edit-chip" onClick={() => onSubmit(action.instruction)}>
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
}
