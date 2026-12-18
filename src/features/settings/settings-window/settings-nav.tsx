import { useState } from "react";
import { SECTIONS, filterSections } from "../model/sections";
import { SectionIcon } from "./section-icons";
import { useSettingsWindow } from "./window-store";

export function SettingsNav() {
  const [query, setQuery] = useState("");
  const section = useSettingsWindow((state) => state.section);
  const pick = useSettingsWindow((state) => state.pick);
  const shown = filterSections(SECTIONS, query);

  function search(text: string) {
    setQuery(text);
    const first = filterSections(SECTIONS, text)[0];
    if (first && text.trim()) pick(first.id);
  }

  return (
    <nav className="st-nav" aria-label="Settings sections">
      <input
        className="st-search"
        placeholder="Search"
        value={query}
        autoFocus
        onChange={(event) => search(event.target.value)}
      />
      <div className="st-nav-list">
        {shown.map((item) => (
          <button
            key={item.id}
            className={`st-nav-item${item.id === section ? " st-nav-item-on" : ""}`}
            aria-current={item.id === section ? "page" : undefined}
            onClick={() => pick(item.id)}
          >
            <SectionIcon id={item.id} />
            <span>{item.name}</span>
          </button>
        ))}
        {shown.length === 0 && <p className="st-nav-empty">No settings match.</p>}
      </div>
    </nav>
  );
}
