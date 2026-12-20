import { Tick02Icon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { normalizeLinkUrl } from "./link-url";

interface Props {
  editor: Editor;
  onClose: () => void;
}

const HINT = "Use an http, https, mailto or folio link";

export function LinkEditor({ editor, onClose }: Props) {
  const current = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [value, setValue] = useState(current);
  const [invalid, setInvalid] = useState(false);

  function apply() {
    const href = normalizeLinkUrl(value);
    if (!href) return setInvalid(true);
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    onClose();
  }

  function remove() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      apply();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      editor.commands.focus();
      onClose();
    }
  }

  return (
    <div className="bubble-link">
      <input
        autoFocus
        className="bubble-link-input"
        data-invalid={invalid}
        value={value}
        placeholder="Paste a link"
        aria-label="Link address"
        aria-invalid={invalid}
        title={HINT}
        onChange={(event) => {
          setValue(event.target.value);
          setInvalid(false);
        }}
        onKeyDown={onKeyDown}
      />
      <button type="button" className="bubble-button" title="Apply link (Enter)" aria-label="Apply link" onMouseDown={(event) => event.preventDefault()} onClick={apply}>
        <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={1.8} />
      </button>
      {current && (
        <button type="button" className="bubble-button" title="Remove link" aria-label="Remove link" onMouseDown={(event) => event.preventDefault()} onClick={remove}>
          <HugeiconsIcon icon={Unlink01Icon} size={16} strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}
