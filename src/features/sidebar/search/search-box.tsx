import { useEffect, useRef } from "react";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { Icon } from "../icons";
import { useSearchStore } from "./search-store";

function openSwitcher() {
  window.dispatchEvent(new CustomEvent("folio:open-switcher"));
}

export function SearchBox() {
  const query = useSearchStore((state) => state.query);
  const open = useSearchStore((state) => state.open);
  const setQuery = useSearchStore((state) => state.setQuery);
  const closeSearch = useSearchStore((state) => state.closeSearch);
  const switcherKeys = useShortcutLabel("quick-switcher");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open && !query) return null;

  return (
    <div className="sb-search" role="search" aria-label="Filter pages">
      <span className="sb-search-icon" aria-hidden="true">
        <Icon name="search" size={14} />
      </span>
      <input
        ref={inputRef}
        value={query}
        placeholder="Filter pages…"
        aria-label="Filter pages"
        spellCheck={false}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeSearch();
          }
        }}
      />
      {query ? (
        <button type="button" className="sb-search-clear" onClick={() => setQuery("")} aria-label="Clear filter">
          <Icon name="close" size={13} />
        </button>
      ) : (
        switcherKeys && (
          <button
            type="button"
            className="sb-search-hint"
            title={`Quick switcher (${switcherKeys})`}
            aria-label={`Open quick switcher (${switcherKeys})`}
            onClick={openSwitcher}
          >
            {switcherKeys}
          </button>
        )
      )}
    </div>
  );
}
