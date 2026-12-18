import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { Icon } from "../icons";
import { useSearchStore } from "./search-store";

function openSwitcher() {
  window.dispatchEvent(new CustomEvent("cairn:open-switcher"));
}

export function SearchBox() {
  const query = useSearchStore((state) => state.query);
  const setQuery = useSearchStore((state) => state.setQuery);
  const switcherKeys = useShortcutLabel("quick-switcher");

  return (
    <label className="sb-search" onClick={openSwitcher}>
      <span className="sb-search-icon"><Icon name="search" size={15} /></span>
      <input
        value={query}
        placeholder="Search"
        spellCheck={false}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setQuery("")}
      />
      {query ? (
        <button className="sb-search-clear" onClick={() => setQuery("")} aria-label="Clear search">
          <Icon name="close" size={13} />
        </button>
      ) : (
        switcherKeys && <kbd className="sb-search-hint">{switcherKeys}</kbd>
      )}
    </label>
  );
}
