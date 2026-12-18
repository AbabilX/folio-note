import { useEffect, useRef } from "react";
import { EMOJI_CHOICES } from "./emoji-choices";

interface EmojiPickerProps {
  onPick: (emoji: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function EmojiPicker({ onPick, onRemove, onClose }: EmojiPickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) onClose();
    };
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  return (
    <div className="emoji-picker" ref={pickerRef}>
      <div className="emoji-grid">
        {EMOJI_CHOICES.map((emoji) => (
          <button key={emoji} className="emoji-choice" onClick={() => onPick(emoji)}>
            {emoji}
          </button>
        ))}
      </div>
      <button className="emoji-remove" onClick={onRemove}>
        Remove icon
      </button>
    </div>
  );
}
