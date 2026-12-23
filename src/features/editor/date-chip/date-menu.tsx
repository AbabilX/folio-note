import type { Editor } from "@tiptap/react";
import { useCallback, type KeyboardEvent } from "react";
import { MonthPicker } from "../../../components/month-picker";
import { localDate } from "../../daily-note/model/local-clock";
import { MenuFrame } from "../../page-menu/menu/menu-frame";
import { dateChangeTransaction } from "./date-edit";
import { useDateMenuStore, type OpenDate } from "./date-menu-store";

const GAP_UNDER_CHIP = 4;

function OpenDateMenu({ openDate: { view, range, rect } }: { openDate: OpenDate }) {
  const close = useDateMenuStore((state) => state.close);
  const at = { x: rect.left, y: rect.top, height: rect.height + GAP_UNDER_CHIP };
  const closeToPage = useCallback(() => {
    close();
    view.focus();
  }, [close, view]);

  function pick(date: string | null) {
    const transaction = view.editable ? dateChangeTransaction(view.state, range, date) : null;
    if (transaction) view.dispatch(transaction);
    closeToPage();
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closeToPage();
  }

  return (
    <MenuFrame at={at} onClose={close}>
      <div onKeyDown={closeOnEscape}>
        <MonthPicker value={range.date} today={localDate(new Date())} onPick={pick} />
      </div>
    </MenuFrame>
  );
}

export function DateMenu({ editor }: { editor: Editor }) {
  const openDate = useDateMenuStore((state) => state.openDate);
  if (!openDate || editor.isDestroyed || openDate.view !== editor.view) return null;
  return <OpenDateMenu key={openDate.range.from} openDate={openDate} />;
}
