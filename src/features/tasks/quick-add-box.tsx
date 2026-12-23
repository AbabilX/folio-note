import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type FormEvent } from "react";
import { useSpacesStore } from "../../stores/spaces-store";
import { dateLabel } from "../editor/date-chip/date-label";
import { parseQuickAdd } from "./model/quick-add";
import { useTasksDataStore } from "./model/tasks-data-store";

export function QuickAddBox({ today }: { today: string }) {
  const spaceId = useSpacesStore((state) => state.activeSpaceId);
  const add = useTasksDataStore((state) => state.add);
  const [typed, setTyped] = useState("");
  const [asText, setAsText] = useState(false);
  const [saving, setSaving] = useState(false);
  const parsed = parseQuickAdd(typed, today);
  const task = asText ? { text: typed.trim(), date: null } : parsed;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || spaceId === null || !task.text) return;
    setSaving(true);
    const added = await add(spaceId, task.text, task.date);
    setSaving(false);
    if (!added) return;
    setTyped("");
    setAsText(false);
  }

  return (
    <form className="tk-add" onSubmit={(event) => void submit(event)}>
      <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={1.8} />
      <input
        value={typed}
        autoFocus
        maxLength={500}
        aria-label="New task"
        placeholder="Add a task, like: Pay rent tomorrow"
        onChange={(event) => {
          setTyped(event.target.value);
          if (!event.target.value) setAsText(false);
        }}
      />
      {task.date && (
        <button type="button" className="tk-add-date" title="Keep these words as text" onClick={() => setAsText(true)}>
          {dateLabel(task.date, today)} <span aria-hidden="true">×</span>
        </button>
      )}
    </form>
  );
}
