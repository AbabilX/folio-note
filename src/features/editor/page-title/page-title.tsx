import { Note01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { IconPicker, NodeIcon, iconFromValue } from "../../node-icon";
import { TEXT_SUGGESTIONS_OFF } from "../text-suggestions/no-text-suggestions";
import { isTypingInAField, shouldFocusTitle } from "./blank-title";
import { usePageTitle } from "./use-page-title";

interface PageTitleProps {
  pageId: number;
  locked: boolean;
  onEnter: () => void;
}

export function PageTitle({ pageId, locked, onEnter }: PageTitleProps) {
  const { title, icon, changeTitle, changeIcon } = usePageTitle(pageId);
  const [pickerOpen, setPickerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    for (const [name, value] of Object.entries(TEXT_SUGGESTIONS_OFF)) inputRef.current?.setAttribute(name, value);
    if (shouldFocusTitle(title, locked, isTypingInAField(document.activeElement))) inputRef.current?.focus();
  }, [pageId]);

  const pick = (nextIcon: string) => {
    changeIcon(nextIcon);
    setPickerOpen(false);
  };

  return (
    <div className="page-title">
      <div className="page-icon-wrap">
        <button
          className={`page-icon${icon ? "" : " is-empty"}`}
          onClick={() => setPickerOpen(!pickerOpen)}
          disabled={locked}
          title="Change icon"
        >
          <NodeIcon icon={iconFromValue(icon, Note01Icon)} size={46} strokeWidth={1.3} emojiClassName="" />
        </button>
        {pickerOpen && <IconPicker value={icon} onPick={pick} onRemove={() => pick("")} onClose={() => setPickerOpen(false)} />}
      </div>
      <input
        ref={inputRef}
        className="page-title-input"
        value={title}
        readOnly={locked}
        placeholder="Untitled"
        onChange={(event) => changeTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onEnter();
          }
        }}
      />
    </div>
  );
}
