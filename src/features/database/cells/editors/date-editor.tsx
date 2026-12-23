import { useRef, useState, type KeyboardEvent } from "react";
import { MonthPicker } from "../../../../components/month-picker";
import { datesForWords } from "../../../editor/date-chip/date-words";
import { formatDate } from "../../../editor/page-properties/date-value";
import { TEXT_SUGGESTIONS_OFF } from "../../../editor/text-suggestions/no-text-suggestions";
import { readValue } from "../../model/read-value";
import { DatabasePopup } from "../../popup";
import { stepForTab, type CellEditorProps } from "./editor-props";

function TypedDate({ date, onPick }: { date: string | undefined; onPick: (date: string) => void }) {
  if (!date) return <p className="db-popup-note" role="status">No date found yet</p>;
  return (
    <button type="button" className="pm-row pm-row-active" onClick={() => onPick(date)}>
      <span className="pm-row-label">{formatDate(date)}</span>
      <span className="pm-row-shortcut">Enter</span>
    </button>
  );
}

export function DateEditor({ row, column, draft, today, onSave, onDone }: CellEditorProps) {
  const [words, setWords] = useState(draft ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  const value = readValue(row, column);
  const date = value.kind === "date" ? value.date : null;
  const typedDate = datesForWords(words, today)[0];

  function finish(next: string | null) {
    onSave(next);
    onDone("stay");
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!words.trim()) return onDone("down");
    if (!typedDate) return;
    onSave(typedDate);
    onDone("down");
  }

  function startTyping(event: KeyboardEvent) {
    const isLetter = [...event.key].length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey;
    if (isLetter && event.target !== inputRef.current) inputRef.current?.focus();
  }

  return (
    <DatabasePopup label={column.label} onClose={() => onDone("stay")} onTab={(backwards) => onDone(stepForTab(backwards))}>
      <div onKeyDownCapture={startTyping}>
        <input
          {...TEXT_SUGGESTIONS_OFF}
          ref={inputRef}
          className="prop-input"
          aria-label="Date in words"
          placeholder="tomorrow, fri, 30 dec"
          data-autofocus={draft !== null || undefined}
          value={words}
          onChange={(event) => setWords(event.target.value)}
          onKeyDown={handleKeys}
        />
        {words.trim() ? (
          <TypedDate date={typedDate} onPick={finish} />
        ) : (
          <MonthPicker value={date} today={today} onPick={finish} />
        )}
      </div>
    </DatabasePopup>
  );
}
