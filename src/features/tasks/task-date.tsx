import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { MonthPicker } from "../../components/month-picker";
import { isRealDate } from "../../components/month-picker/model/calendar-date";
import { dateLabel } from "../editor/date-chip/date-label";
import { MenuFrame, type MenuPoint } from "../page-menu/menu/menu-frame";

interface TaskDateProps {
  date: string | null;
  today: string;
  done: boolean;
  onPick: (date: string | null) => void;
}

const GAP = 4;

export function TaskDate({ date, today, done, onPick }: TaskDateProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuAt, setMenuAt] = useState<(MenuPoint & { height: number }) | null>(null);
  const shown = date && isRealDate(date) ? date : null;
  const overdue = !done && shown !== null && shown < today;

  const close = useCallback(() => setMenuAt(null), []);

  function open() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setMenuAt({ x: rect.left, y: rect.top, height: rect.height + GAP });
  }

  function closeAndRefocus() {
    close();
    buttonRef.current?.focus();
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closeAndRefocus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`tk-date${shown ? "" : " tk-date-empty"}${overdue ? " tk-date-overdue" : ""}`}
        aria-label={shown ? `Change date, ${dateLabel(shown, today)}` : "Add a date"}
        data-task-action="date"
        onClick={open}
      >
        {shown ? dateLabel(shown, today) : <HugeiconsIcon icon={Calendar03Icon} size={15} strokeWidth={1.6} />}
      </button>
      {menuAt && (
        <MenuFrame at={menuAt} onClose={close}>
          <div onKeyDown={closeOnEscape}>
            <MonthPicker
              value={shown}
              today={today}
              onPick={(picked) => {
                closeAndRefocus();
                onPick(picked);
              }}
            />
          </div>
        </MenuFrame>
      )}
    </>
  );
}
