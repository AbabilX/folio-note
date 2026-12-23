import type { KeyboardEvent } from "react";
import { stepIndex } from "../../../../components/center-dialog/model/step-index";

const COMPOSING_KEY_CODE = 229;

interface ChoiceKeys {
  query: string;
  count: number;
  highlighted: number;
  setHighlighted: (index: number) => void;
  pick: (index: number) => void;
  removeLast: () => void;
  finish: () => void;
}

export function choiceKeyHandler({ query, count, highlighted, setHighlighted, pick, removeLast, finish }: ChoiceKeys) {
  return (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === COMPOSING_KEY_CODE) return;
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (event.key in steps) setHighlighted(stepIndex(highlighted, steps[event.key], count));
    else if (event.key === "Enter" && highlighted >= 0 && highlighted < count) pick(highlighted);
    else if (event.key === "Enter") finish();
    else if (event.key === "Backspace" && query === "" && !event.repeat) removeLast();
    else return;
    event.preventDefault();
  };
}
