import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useSlashStore } from "./slash-store";

const MENU_MAX_HEIGHT = 320;
const GAP_UNDER_CARET = 6;

function OpenSlashMenu({ rect }: { rect: DOMRect }) {
  const { items, selected, choose } = useSlashStore();
  const anchor = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_CARET };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: MENU_MAX_HEIGHT });

  useEffect(() => {
    const active = popupRef.current?.querySelector<HTMLElement>("[data-active='true']");
    active?.scrollIntoView({ block: "nearest" });
  }, [selected, popupRef]);

  return (
    <div className="slash-menu" style={hiddenStyle} ref={popupRef} onMouseDown={(event) => event.preventDefault()}>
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

export function SlashMenu({ editor }: { editor: Editor }) {
  const { open, rect, owner } = useSlashStore();
  if (!open || !rect || owner !== editor) return null;
  return <OpenSlashMenu rect={rect} />;
}
