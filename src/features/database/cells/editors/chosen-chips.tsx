import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Choice } from "./choice-list";

interface ChosenChipsProps {
  choices: Choice[];
  chosen: string[];
  onRemove: (key: string) => void;
}

export function ChosenChips({ choices, chosen, onRemove }: ChosenChipsProps) {
  const picked = chosen.flatMap((key) => choices.find((choice) => choice.key === key) ?? []);
  if (picked.length === 0) return null;
  return (
    <div className="db-chosen">
      {picked.map((choice) => (
        <span key={choice.key} className="db-chosen-item">
          {choice.chip}
          <button
            type="button"
            className="db-chosen-remove"
            tabIndex={-1}
            aria-label={`Remove ${choice.label}`}
            title={`Remove ${choice.label}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onRemove(choice.key)}
          >
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        </span>
      ))}
    </div>
  );
}
