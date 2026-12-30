import { useEffect, useRef } from "react";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { SharedLinkOffer, openSharedLink, useSharedLink } from "../../open-shared";
import { Icon } from "../icons";
import { useSearchStore } from "./search-store";
import "./shared-link.css";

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
  const sharedLink = useSharedLink(query);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open && !query) return null;

  function openShared(address: string) {
    closeSearch();
    openSharedLink(address);
  }

  return (
    <>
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
            if (event.key === "Enter" && sharedLink && !event.nativeEvent.isComposing) {
              event.preventDefault();
              openShared(sharedLink);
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
      {sharedLink && (
        <div className="sb-shared-link" role="listbox" aria-label="Shared note">
          <SharedLinkOffer address={sharedLink} selected onOpen={() => openShared(sharedLink)} />
        </div>
      )}
    </>
  );
}
