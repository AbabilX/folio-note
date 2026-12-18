import { Icon } from "../icons";
import { useSearchStore } from "./search-store";

export function SearchBox() {
  const query = useSearchStore((state) => state.query);
  const setQuery = useSearchStore((state) => state.setQuery);

  return (
    <label className="sb-search">
      <span className="sb-search-icon"><Icon name="search" size={13} /></span>
      <input
        value={query}
        placeholder="Search"
        spellCheck={false}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setQuery("")}
      />
      {query && (
        <button className="sb-search-clear" onClick={() => setQuery("")} aria-label="Clear search">
          <Icon name="close" size={12} />
        </button>
      )}
    </label>
  );
}
