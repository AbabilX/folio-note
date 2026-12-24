import { Note01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { IconPicker, NodeIcon, iconFromValue } from "../../node-icon";
import { CoverPicker } from "../page-cover/cover-picker";
import { pickAndUploadCover, saveCover } from "../page-cover/save-cover";
import { TitleTools } from "../page-cover/title-tools";
import { useCoverPicker } from "../page-cover/use-cover-picker";
import { useHasCover } from "../page-cover/use-has-cover";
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
  const coverPicker = useCoverPicker();
  const hasCover = useHasCover(pageId);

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
      {(icon || pickerOpen) && (
        <div className="page-icon-wrap">
          {icon && (
            <button className="page-icon" onClick={() => setPickerOpen(!pickerOpen)} disabled={locked} title="Change icon">
              <NodeIcon icon={iconFromValue(icon, Note01Icon)} size={46} strokeWidth={1.3} emojiClassName="" />
            </button>
          )}
          {pickerOpen && <IconPicker value={icon} onPick={pick} onRemove={() => pick("")} onClose={() => setPickerOpen(false)} />}
        </div>
      )}
      <TitleTools hasIcon={icon !== ""} hasCover={hasCover} locked={locked} onAddIcon={() => setPickerOpen(true)} onAddCover={coverPicker.open} />
      {coverPicker.anchor && (
        <CoverPicker
          anchor={coverPicker.anchor}
          onGradient={(name) => void saveCover(pageId, { kind: "gradient", name })}
          onUpload={() => void pickAndUploadCover(pageId)}
          onClose={coverPicker.close}
        />
      )}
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
