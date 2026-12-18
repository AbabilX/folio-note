import { useEffect, useState, type KeyboardEvent } from "react";

interface ImageCaptionProps {
  caption: string | null;
  selected: boolean;
  editable: boolean;
  onChange: (caption: string | null) => void;
}

const MAX_CAPTION_LENGTH = 300;

export function ImageCaption({ caption, selected, editable, onChange }: ImageCaptionProps) {
  const [draft, setDraft] = useState(caption ?? "");
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(caption ?? "");
  }, [caption, focused]);

  if (!draft && !(editable && (selected || focused))) return null;

  function change(value: string) {
    setDraft(value);
    onChange(value.trim() ? value : null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <figcaption className="image-caption">
      <input
        value={draft}
        placeholder="Add a caption…"
        aria-label="Image caption"
        dir="auto"
        maxLength={MAX_CAPTION_LENGTH}
        readOnly={!editable}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
      />
    </figcaption>
  );
}
