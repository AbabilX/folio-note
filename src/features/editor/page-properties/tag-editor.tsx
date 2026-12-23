import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { stepIndex } from "../../../components/center-dialog/model/step-index";
import { TEXT_SUGGESTIONS_OFF } from "../text-suggestions/no-text-suggestions";
import { addTags } from "./properties-model";
import { suggestTags, tagKeyAction } from "./tag-input-model";
import { tagTint } from "./tag-tint";
import { useTagSuggestions } from "./use-tag-suggestions";

interface TagEditorProps {
  tags: string[];
  spaceId: number | null;
  onSave: (tags: string[]) => void;
  onDone: () => void;
}

export function TagEditor({ tags, spaceId, onSave, onDone }: TagEditorProps) {
  const [draft, setDraft] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestions = suggestTags(useTagSuggestions(spaceId), tags, draft);

  function type(value: string) {
    setDraft(value);
    setHighlighted(-1);
  }

  function add(text: string) {
    const next = addTags(tags, text);
    if (next) onSave(next);
    type("");
    inputRef.current?.focus();
  }

  function remove(removed: string) {
    onSave(tags.filter((tag) => tag !== removed));
    inputRef.current?.focus();
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    const action = tagKeyAction(event.nativeEvent, draft);
    if (!action) return;
    event.preventDefault();
    if (action === "commit" && event.key === "Enter" && !draft && highlighted < 0) onDone();
    else if (action === "commit") add(suggestions[highlighted] ?? draft);
    else if (action === "remove-last") tags.length > 0 && remove(tags[tags.length - 1]);
    else setHighlighted(stepIndex(highlighted, action === "next" ? 1 : -1, suggestions.length));
  }

  return (
    <>
      <div className="prop-popup-tags">
        {tags.map((tag) => (
          <button key={tag} type="button" className="prop-chip prop-tag" style={tagTint(tag)} aria-label={`Remove tag ${tag}`} onClick={() => remove(tag)}>
            <span className="prop-chip-text">{tag}</span>
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        ))}
      </div>
      <input
        {...TEXT_SUGGESTIONS_OFF}
        ref={inputRef}
        className="prop-input"
        aria-label="New tag"
        placeholder="Type a tag, then Enter"
        data-autofocus
        value={draft}
        onChange={(event) => {
          const composing = (event.nativeEvent as InputEvent).isComposing;
          if (!composing && event.target.value.includes(",")) add(event.target.value);
          else type(event.target.value);
        }}
        onKeyDown={handleKeys}
      />
      {suggestions.map((tag, index) => (
        <button key={tag} type="button" className={`pm-row${index === highlighted ? " pm-row-active" : ""}`} onClick={() => add(tag)}>
          <span className="prop-chip prop-tag" style={tagTint(tag)}>{tag}</span>
        </button>
      ))}
    </>
  );
}
