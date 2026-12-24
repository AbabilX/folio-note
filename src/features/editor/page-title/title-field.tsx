import type { KeyboardEvent, Ref } from "react";
import { pasteOnOneLine } from "./paste-on-one-line";
import "./title-field.css";

interface TitleFieldProps {
  ref?: Ref<HTMLTextAreaElement>;
  title: string;
  locked: boolean;
  onChange: (title: string) => void;
  onEnter: () => void;
}

export function TitleField({ ref, title, locked, onChange, onEnter }: TitleFieldProps) {
  const handleKeys = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onEnter();
  };

  return (
    <div className="page-title-field" data-title={title}>
      <textarea
        ref={ref}
        className="page-title-input"
        rows={1}
        value={title}
        readOnly={locked}
        placeholder="Untitled"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeys}
        onPaste={(event) => !locked && pasteOnOneLine(event)}
      />
    </div>
  );
}
