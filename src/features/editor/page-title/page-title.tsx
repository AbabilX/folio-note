import { HugeiconsIcon } from "@hugeicons/react";
import { Note01Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { EmojiPicker } from "./emoji-picker";
import { usePageTitle } from "./use-page-title";

interface PageTitleProps {
  pageId: number;
  locked: boolean;
  onEnter: () => void;
}

export function PageTitle({ pageId, locked, onEnter }: PageTitleProps) {
  const { title, icon, changeTitle, changeIcon } = usePageTitle(pageId);
  const [pickerOpen, setPickerOpen] = useState(false);

  const pick = (emoji: string) => {
    changeIcon(emoji);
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
          {icon || <HugeiconsIcon icon={Note01Icon} size={46} strokeWidth={1.3} />}
        </button>
        {pickerOpen && <EmojiPicker onPick={pick} onRemove={() => pick("")} onClose={() => setPickerOpen(false)} />}
      </div>
      <input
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
