import { useEffect, useLayoutEffect, useRef } from "react";
import { useToastStore } from "../../../../stores/toast-store";
import { TEXT_SUGGESTIONS_OFF } from "../../../editor/text-suggestions/no-text-suggestions";
import { useSaveOnRemove } from "../../popup/use-save-on-remove";
import { useInlineDraft, type InlineDraftInput } from "./use-inline-draft";
import "./inline-input.css";

interface InlineInputProps extends Omit<InlineDraftInput, "refusal" | "onRefuse"> {
  label: string;
  refusal?: string;
  numeric?: boolean;
}

export function InlineInput({ label, refusal = "", numeric, ...input }: InlineInputProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const { text, type, refused, handleKeys, leave } = useInlineDraft({ ...input, refusal, onRefuse: useToastStore.getState().show });
  useSaveOnRemove(fieldRef, leave);

  function leaveUnlessWindowLostFocus() {
    if (document.activeElement !== fieldRef.current) leave();
  }

  useEffect(() => {
    const field = fieldRef.current;
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [text]);

  return (
    <textarea
      {...TEXT_SUGGESTIONS_OFF}
      ref={fieldRef}
      rows={1}
      className={`db-inline-input${numeric ? " db-inline-number" : ""}`}
      aria-label={label}
      aria-invalid={refused}
      inputMode={numeric ? "decimal" : undefined}
      value={text}
      onChange={(event) => type(input.multiline ? event.target.value : event.target.value.replace(/\n/g, " "))}
      onKeyDown={handleKeys}
      onBlur={leaveUnlessWindowLostFocus}
    />
  );
}
