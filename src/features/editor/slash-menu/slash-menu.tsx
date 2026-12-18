import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import { useSlashStore } from "./slash-store";

const MENU_HEIGHT = 320;

function menuPosition(rect: DOMRect) {
  const fitsBelow = rect.bottom + MENU_HEIGHT + 12 < window.innerHeight;
  if (fitsBelow) return { top: rect.bottom + 6, left: rect.left };
  return { bottom: window.innerHeight - rect.top + 6, left: rect.left };
}

export function SlashMenu({ editor }: { editor: Editor }) {
  const { open, items, selected, rect, choose, owner } = useSlashStore();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>("[data-active='true']");
    active?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  if (!open || !rect || owner !== editor) return null;

  return (
    <div className="slash-menu" style={menuPosition(rect)} ref={listRef} onMouseDown={(event) => event.preventDefault()}>
      {items.length === 0 && <div className="slash-menu-empty">No results</div>}
      {items.map((item, index) => (
        <button
          key={item.id}
          className="slash-menu-item"
          data-active={index === selected}
          onMouseEnter={() => useSlashStore.setState({ selected: index })}
          onClick={() => choose(item)}
        >
          <span className="slash-menu-icon">
            <HugeiconsIcon icon={item.icon} size={17} strokeWidth={1.6} />
          </span>
          <span className="slash-menu-text">
            <span className="slash-menu-title">{item.title}</span>
            <span className="slash-menu-hint">{item.hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
