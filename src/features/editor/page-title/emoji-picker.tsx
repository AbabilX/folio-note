import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { useState, type KeyboardEvent } from "react";
import { CenterDialog, DialogEmpty } from "../../../components/center-dialog";
import { filterEmojis } from "./emoji-search";

interface EmojiPickerProps {
  onPick: (emoji: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function EmojiPicker({ onPick, onRemove, onClose }: EmojiPickerProps) {
  const [query, setQuery] = useState("");
  const emojis = filterEmojis(query);

  function pickFirst(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing || emojis.length === 0) return;
    event.preventDefault();
    onPick(emojis[0]);
  }

  return (
    <CenterDialog
      open
      onClose={onClose}
      title="Choose an icon"
      width={420}
      searchPlaceholder="Search icons"
      onSearch={setQuery}
      onSearchKeyDown={pickFirst}
      footer={
        <>
          <span className="cd-footer-note">Enter picks the first one</span>
          <button className="cd-button" onClick={onRemove}>
            Remove icon
          </button>
        </>
      }
    >
      {emojis.length === 0 ? (
        <DialogEmpty icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />} title="No icon matches" hint="Try another word, like “star” or “home”." />
      ) : (
        <div className="emoji-grid">
          {emojis.map((emoji) => (
            <button key={emoji} className="emoji-choice" onClick={() => onPick(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
    </CenterDialog>
  );
}
