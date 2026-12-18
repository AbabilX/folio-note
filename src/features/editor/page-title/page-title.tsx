import { useState } from "react";
import { EmojiPicker } from "./emoji-picker";
import { usePageTitle } from "./use-page-title";

interface PageTitleProps {
  pageId: number;
  onEnter: () => void;
}

export function PageTitle({ pageId, onEnter }: PageTitleProps) {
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
          title="Change icon"
        >
          {icon || "📄"}
        </button>
        {pickerOpen && <EmojiPicker onPick={pick} onRemove={() => pick("")} onClose={() => setPickerOpen(false)} />}
      </div>
      <input
        className="page-title-input"
        value={title}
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
