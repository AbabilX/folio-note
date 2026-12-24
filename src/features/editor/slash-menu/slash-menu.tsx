import type { Editor } from "@tiptap/react";
import { Fragment, useEffect } from "react";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { headingAt } from "./slash-groups";
import { SlashRow } from "./slash-row";
import { useSlashStore } from "./slash-store";
import "./slash-menu.css";

const MENU_MAX_HEIGHT = 360;
const GAP_UNDER_CARET = 6;

function OpenSlashMenu({ rect }: { rect: DOMRect }) {
  const { items, searching, selected, choose } = useSlashStore();
  const anchor = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_CARET };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: MENU_MAX_HEIGHT });

  useEffect(() => {
    const menu = popupRef.current;
    if (selected === 0) menu?.scrollTo({ top: 0 });
    else menu?.querySelector("[data-active='true']")?.scrollIntoView({ block: "nearest" });
  }, [selected, popupRef]);

  return (
    <div className="slash-menu" role="listbox" aria-label="Blocks" style={hiddenStyle} ref={popupRef} onMouseDown={(event) => event.preventDefault()}>
      {items.length === 0 && <div className="slash-menu-empty">No results</div>}
      {items.map((item, index) => {
        const heading = searching ? null : headingAt(items, index);
        return (
          <Fragment key={item.id}>
            {heading && (
              <div className="slash-menu-heading" role="presentation">
                {heading}
              </div>
            )}
            <SlashRow item={item} active={index === selected} onPoint={() => useSlashStore.setState({ selected: index })} onChoose={() => choose(item)} />
          </Fragment>
        );
      })}
    </div>
  );
}

export function SlashMenu({ editor }: { editor: Editor }) {
  const { open, rect, owner } = useSlashStore();
  if (!open || !rect || owner !== editor) return null;
  return <OpenSlashMenu rect={rect} />;
}
