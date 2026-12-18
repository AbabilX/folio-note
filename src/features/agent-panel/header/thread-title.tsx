import { useState } from "react";
import { useAgentStore } from "../../../stores/agent-store";

export function ThreadTitle() {
  const title = useAgentStore((state) => state.thread.title);
  const rename = useAgentStore((state) => state.rename);
  const [draft, setDraft] = useState<string | null>(null);

  function save() {
    if (draft !== null) void rename(draft);
    setDraft(null);
  }

  if (draft !== null) {
    return (
      <input
        className="ap-title-input"
        value={draft}
        maxLength={80}
        autoFocus
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Enter") save();
          if (event.key === "Escape") setDraft(null);
        }}
      />
    );
  }

  return (
    <button className="ap-title" title={`${title} — click to rename`} onClick={() => setDraft(title)}>
      {title}
    </button>
  );
}
