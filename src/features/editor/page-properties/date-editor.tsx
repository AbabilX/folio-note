import { isCalendarDate } from "./date-value";

interface DateEditorProps {
  date: string | null;
  onSave: (date: string) => void;
  onDone: () => void;
}

function leaveTabStop(stop: HTMLElement) {
  const next = stop.nextElementSibling ?? stop.previousElementSibling;
  (next as HTMLElement | null)?.focus();
}

export function DateEditor({ date, onSave, onDone }: DateEditorProps) {
  return (
    <>
      <input
        type="date"
        className="prop-input"
        aria-label="Date"
        data-autofocus
        defaultValue={date ?? ""}
        min="1900-01-01"
        max="2999-12-31"
        onChange={(event) => isCalendarDate(event.target.value) && onSave(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onDone();
        }}
      />
      <input className="prop-tab-stop" aria-hidden readOnly onFocus={(event) => leaveTabStop(event.currentTarget)} />
      {date && (
        <button
          type="button"
          className="pm-row prop-remove"
          onClick={() => {
            onSave("");
            onDone();
          }}
        >
          Remove date
        </button>
      )}
    </>
  );
}
