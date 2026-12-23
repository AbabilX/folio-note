import { useRef, useState, type KeyboardEvent } from "react";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";
import { cleanName } from "../model/clean-text";
import { useSaveOnRemove } from "./use-save-on-remove";

interface NameInputProps {
  label: string;
  name: string;
  limit: number;
  autoFocus?: boolean;
  onSave: (name: string) => boolean | void;
  onDone?: () => void;
}

export function NameInput({ label, name, limit, autoFocus, onSave, onDone }: NameInputProps) {
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  useSaveOnRemove(inputRef, save);

  function save() {
    const next = cleanName(draft, limit);
    if (cancelled.current || next === name) return;
    if (!next || onSave(next) === false) setDraft(name);
  }

  function handleKeys(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") cancelled.current = true;
    if (event.key !== "Enter") return;
    event.preventDefault();
    save();
    onDone?.();
  }

  return (
    <input
      {...TEXT_SUGGESTIONS_OFF}
      ref={inputRef}
      className="prop-input"
      aria-label={label}
      data-autofocus={autoFocus || undefined}
      value={draft}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={handleKeys}
    />
  );
}
