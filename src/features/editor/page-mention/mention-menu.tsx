import { Note01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useMentionStore } from "./mention-store";
import "./page-mention.css";

const MENU_MAX_HEIGHT = 320;
const GAP_UNDER_CARET = 6;

function OpenMentionMenu({ rect }: { rect: DOMRect }) {
  const { pages, selected, choose } = useMentionStore();
  const anchor = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_CARET };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: MENU_MAX_HEIGHT });

  useEffect(() => {
    const active = popupRef.current?.querySelector<HTMLElement>("[data-active='true']");
    active?.scrollIntoView({ block: "nearest" });
  }, [selected, popupRef]);

  return (
    <div className="slash-menu mention-menu" style={hiddenStyle} ref={popupRef} onMouseDown={(event) => event.preventDefault()}>
      <div className="mention-menu-heading">Link to page</div>
      {pages.length === 0 && <div className="slash-menu-empty">No pages found</div>}
      {pages.map((page, index) => (
        <button
          key={page.id}
          className="slash-menu-item"
          data-active={index === selected}
          onMouseEnter={() => useMentionStore.setState({ selected: index })}
          onClick={() => choose(page)}
        >
          <span className="slash-menu-icon">
            {page.icon ? <span>{page.icon}</span> : <HugeiconsIcon icon={Note01Icon} size={17} strokeWidth={1.6} />}
          </span>
          <span className="slash-menu-text">
            <span className="slash-menu-title">{page.title || "Untitled"}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function MentionMenu({ editor }: { editor: Editor }) {
  const { open, rect, owner } = useMentionStore();
  if (!open || !rect || owner !== editor) return null;
  return <OpenMentionMenu rect={rect} />;
}
