import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId, useState } from "react";
import { TEXT_SUGGESTIONS_OFF } from "../../../editor/text-suggestions/no-text-suggestions";
import { DatabasePopup } from "../../popup";
import { canCreateChoice, filterChoices, startIndex, type Choice } from "./choice-list";
import { ChoiceRow } from "./choice-row";
import { ChosenChips } from "./chosen-chips";
import { stepForTab, type EditStep } from "./editor-props";
import { choiceKeyHandler } from "./use-choice-keys";
import "./choice-picker.css";

interface ChoicePickerProps {
  label: string;
  choices: Choice[];
  chosen: string[];
  many?: boolean;
  draft: string | null;
  onToggle: (key: string) => void;
  onCreate?: (name: string) => void;
  onDone: (step: EditStep) => void;
}

export function ChoicePicker({ label, choices, chosen, many = false, draft, onToggle, onCreate, onDone }: ChoicePickerProps) {
  const listId = useId();
  const [query, setQuery] = useState(draft ?? "");
  const [highlighted, setHighlighted] = useState(() => startIndex(choices, chosen, many, draft ?? ""));
  const found = filterChoices(choices, query);
  const canCreate = onCreate !== undefined && canCreateChoice(choices, query);
  const count = found.length + (canCreate ? 1 : 0);

  function type(text: string) {
    setQuery(text);
    setHighlighted(startIndex(filterChoices(choices, text), chosen, many, text));
  }

  function pick(index: number, step: EditStep) {
    if (index < found.length) {
      if (many || !chosen.includes(found[index].key)) onToggle(found[index].key);
    } else onCreate?.(query);
    if (!many) return onDone(step);
    type("");
  }

  function clearLast() {
    const last = chosen[chosen.length - 1];
    if (last !== undefined) onToggle(last);
  }

  const handleKeys = choiceKeyHandler({
    query,
    count,
    highlighted,
    setHighlighted,
    pick: (index) => pick(index, "down"),
    removeLast: clearLast,
    finish: () => onDone("down"),
  });

  return (
    <DatabasePopup label={label} onClose={() => onDone("stay")} onTab={(backwards) => onDone(stepForTab(backwards))}>
      <ChosenChips choices={choices} chosen={chosen} onRemove={onToggle} />
      <input
        {...TEXT_SUGGESTIONS_OFF}
        className="prop-input"
        role="combobox"
        aria-label={label}
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={highlighted >= 0 && highlighted < count ? `${listId}-${highlighted}` : undefined}
        placeholder={onCreate ? "Find or create" : "Find"}
        data-autofocus
        value={query}
        onChange={(event) => type(event.target.value)}
        onKeyDown={handleKeys}
      />
      <div id={listId} className="db-choices" role="listbox" aria-label={label} aria-multiselectable={many}>
        {found.map((choice, index) => (
          <ChoiceRow key={choice.key} id={`${listId}-${index}`} active={index === highlighted} chosen={chosen.includes(choice.key)} onPick={() => pick(index, "stay")}>
            {choice.chip}
          </ChoiceRow>
        ))}
        {canCreate && (
          <ChoiceRow id={`${listId}-${found.length}`} active={highlighted === found.length} chosen={false} onPick={() => pick(found.length, "stay")}>
            <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.8} />
            <span className="db-text">Create “{query.trim()}”</span>
          </ChoiceRow>
        )}
        {count === 0 && <p className="pm-empty">Nothing found</p>}
      </div>
    </DatabasePopup>
  );
}
