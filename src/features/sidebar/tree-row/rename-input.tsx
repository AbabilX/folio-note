import { useState } from "react";

interface RenameInputProps {
  initial: string;
  onDone: (title: string | null) => void;
}

export function RenameInput({ initial, onDone }: RenameInputProps) {
  const [value, setValue] = useState(initial);

  function finish() {
    const title = value.trim();
    onDone(title && title !== initial ? title : null);
  }

  return (
    <input
      className="sb-rename"
      value={value}
      autoFocus
      spellCheck={false}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setValue(event.target.value)}
      onBlur={finish}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish();
        if (event.key === "Escape") onDone(null);
      }}
    />
  );
}
