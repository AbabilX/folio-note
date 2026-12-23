import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";

export function SearchBox({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = open || query !== "";

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    onQuery("");
    setOpen(false);
  }

  if (!shown) {
    return (
      <button type="button" className="db-icon-button" aria-label="Search in this view" title="Search in this view" onClick={() => setOpen(true)}>
        <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.7} />
      </button>
    );
  }
  return (
    <div className="db-search">
      <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.7} aria-hidden="true" />
      <input
        {...TEXT_SUGGESTIONS_OFF}
        ref={inputRef}
        aria-label="Search in this view"
        placeholder="Search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onBlur={() => !query && setOpen(false)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.stopPropagation();
          close();
        }}
      />
      {query && (
        <button type="button" className="db-icon-button" aria-label="Clear search" title="Clear search" onClick={close}>
          <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}
