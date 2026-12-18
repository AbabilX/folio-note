import { useState } from "react";
import { SPACE_EMOJIS } from "./space-emojis";

interface SpaceFormProps {
  initialName?: string;
  initialIcon?: string;
  submitLabel: string;
  onSubmit: (name: string, icon: string) => void;
  onCancel: () => void;
}

export function SpaceForm({ initialName = "", initialIcon = SPACE_EMOJIS[0], submitLabel, onSubmit, onCancel }: SpaceFormProps) {
  const [name, setName] = useState(initialName);
  const [icon, setIcon] = useState(initialIcon);

  function submit() {
    if (name.trim()) onSubmit(name.trim(), icon);
  }

  return (
    <div className="sb-space-form">
      <input
        className="sb-space-form-name"
        value={name}
        autoFocus
        placeholder="Space name"
        maxLength={60}
        spellCheck={false}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
          if (event.key === "Escape") onCancel();
        }}
      />
      <div className="sb-emoji-grid">
        {SPACE_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            className={`sb-emoji${emoji === icon ? " sb-emoji-picked" : ""}`}
            onClick={() => setIcon(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className="sb-confirm-actions">
        <button className="sb-confirm-cancel" onClick={onCancel}>Cancel</button>
        <button className="sb-confirm-save" onClick={submit} disabled={!name.trim()}>{submitLabel}</button>
      </div>
    </div>
  );
}
