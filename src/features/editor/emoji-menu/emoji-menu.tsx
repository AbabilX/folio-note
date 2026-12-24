import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useEmojiStore } from "./emoji-store";
import "./emoji-menu.css";

const MENU_MAX_HEIGHT = 320;
const GAP_UNDER_CARET = 6;

function OpenEmojiMenu({ rect }: { rect: DOMRect }) {
  const { items, selected, choose } = useEmojiStore();
  const anchor = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_CARET };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: MENU_MAX_HEIGHT });

  useEffect(() => {
    const active = popupRef.current?.querySelector<HTMLElement>("[data-active='true']");
    active?.scrollIntoView({ block: "nearest" });
  }, [selected, popupRef]);

  return (
    <div className="slash-menu emoji-menu" style={hiddenStyle} ref={popupRef} onMouseDown={(event) => event.preventDefault()}>
      {items.map((item, index) => (
        <button key={item.emoji} className="slash-menu-item" data-active={index === selected} onMouseEnter={() => useEmojiStore.setState({ selected: index })} onClick={() => choose(item)}>
          <span className="slash-menu-icon">{item.emoji}</span>
          <span className="slash-menu-text">
            <span className="slash-menu-title">{item.name}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function EmojiMenu({ editor }: { editor: Editor }) {
  const { open, rect, owner } = useEmojiStore();
  if (!open || !rect || owner !== editor) return null;
  return <OpenEmojiMenu rect={rect} />;
}
