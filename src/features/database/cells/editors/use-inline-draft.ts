import { useRef, useState, type KeyboardEvent } from "react";
import { stepForTab, type EditStep } from "./editor-props";

const COMPOSING_KEY_CODE = 229;

export interface InlineDraftInput {
  initial: string;
  draft: string | null;
  multiline?: boolean;
  parse: (typed: string) => string | null | undefined;
  refusal: string;
  onRefuse: (message: string) => void;
  onSave: (value: string | null) => void;
  onDone: (step: EditStep) => void;
}

export function useInlineDraft({ initial, draft, multiline, parse, refusal, onRefuse, onSave, onDone }: InlineDraftInput) {
  const [text, setText] = useState(draft ?? initial);
  const [refused, setRefused] = useState(false);
  const finished = useRef(false);

  function type(next: string) {
    setText(next);
    setRefused(false);
  }

  function finish(step: EditStep) {
    if (finished.current) return;
    const value = parse(text);
    if (value === undefined) onRefuse(refusal);
    if (value === undefined && step !== "leave") return setRefused(true);
    finished.current = true;
    if (value !== undefined && text !== initial) onSave(value);
    onDone(step);
  }

  function cancel() {
    finished.current = true;
    onDone("stay");
  }

  function handleKeys(event: KeyboardEvent) {
    const { key, shiftKey, nativeEvent } = event;
    event.stopPropagation();
    if (nativeEvent.isComposing || nativeEvent.keyCode === COMPOSING_KEY_CODE) return;
    if (key === "Enter" && shiftKey && multiline) return;
    if (!["Enter", "Tab", "Escape"].includes(key)) return;
    event.preventDefault();
    if (key === "Escape") return cancel();
    finish(key === "Tab" ? stepForTab(shiftKey) : "down");
  }

  return { text, type, refused, handleKeys, leave: () => finish("leave") };
}
