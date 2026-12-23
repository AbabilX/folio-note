import { Calendar03Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { NodeIcon, iconFromValue } from "../../node-icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { Fragment, useEffect } from "react";
import type { AtMenuItem } from "../date-chip/date-items";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useMentionStore } from "./mention-store";
import "./page-mention.css";

const MENU_MAX_HEIGHT = 320;
const GAP_UNDER_CARET = 6;

function headingFor(items: AtMenuItem[], index: number): string | null {
  const isDate = Boolean(items[index].date);
  if (index > 0 && isDate === Boolean(items[index - 1].date)) return null;
  return isDate ? "Date" : "Link to page";
}

function itemIcon(item: AtMenuItem) {
  if (item.date) return <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={1.6} />;
  return <NodeIcon icon={iconFromValue(item.icon, Note01Icon)} strokeWidth={1.6} emojiClassName="" />;
}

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
      {pages.length === 0 && <div className="slash-menu-empty">No pages found</div>}
      {pages.map((page: AtMenuItem, index) => (
        <Fragment key={page.id}>
          {headingFor(pages, index) && <div className="mention-menu-heading">{headingFor(pages, index)}</div>}
          <button className="slash-menu-item" data-active={index === selected} onMouseEnter={() => useMentionStore.setState({ selected: index })} onClick={() => choose(page)}>
            <span className="slash-menu-icon">{itemIcon(page)}</span>
            <span className="slash-menu-text">
              <span className="slash-menu-title">{page.title || "Untitled"}</span>
              {page.date && <span className="slash-menu-hint">{page.date}</span>}
            </span>
          </button>
        </Fragment>
      ))}
    </div>
  );
}

export function MentionMenu({ editor }: { editor: Editor }) {
  const { open, rect, owner } = useMentionStore();
  if (!open || !rect || owner !== editor) return null;
  return <OpenMentionMenu rect={rect} />;
}
