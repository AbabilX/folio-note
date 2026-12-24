import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, type KeyboardEvent } from "react";
import { MenuFrame } from "../../page-menu/menu/menu-frame";
import { CALLOUT_LOOKS, lookOf } from "./callout-looks";
import { useCalloutMenuStore, type OpenCalloutMenu } from "./callout-menu-store";
import { setCalloutIcon } from "./change-callout";
import { nextLookIndex } from "./picker-keys";

const GAP_UNDER_ICON = 4;

function LookPicker({ open: { view, position, icon, rect } }: { open: OpenCalloutMenu }) {
  const close = useCalloutMenuStore((state) => state.close);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const current = CALLOUT_LOOKS.indexOf(lookOf(icon));
  const at = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_ICON };
  const closeToPage = useCallback(() => {
    close();
    view.focus();
  }, [close, view]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => buttons.current[current]?.focus());
    return () => cancelAnimationFrame(frame);
  }, [current]);

  function pick(picked: string) {
    setCalloutIcon(view, position, picked);
    closeToPage();
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      closeToPage();
      return;
    }
    const next = nextLookIndex(index, event.key, CALLOUT_LOOKS.length);
    if (next === null) return;
    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <MenuFrame at={at} onClose={close}>
      <div className="callout-picker">
        {CALLOUT_LOOKS.map((look, index) => (
          <button
            type="button"
            role="menuitemradio"
            aria-checked={index === current}
            key={look.tone}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            className="callout-choice"
            data-look={look.tone}
            onClick={() => pick(look.icon)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span aria-hidden="true">{look.icon}</span>
            {look.name}
          </button>
        ))}
      </div>
    </MenuFrame>
  );
}

export function CalloutMenu({ editor }: { editor: Editor }) {
  const open = useCalloutMenuStore((state) => state.open);
  if (!open || editor.isDestroyed || open.view !== editor.view) return null;
  return <LookPicker key={open.position} open={open} />;
}
