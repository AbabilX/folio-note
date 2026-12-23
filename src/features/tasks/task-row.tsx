import { Note01Icon } from "@hugeicons/core-free-icons";
import type { TaskEntry } from "../../lib/types";
import { iconFromValue, NodeIcon } from "../node-icon";
import { openTaskPage } from "./open-task-page";
import { taskKey, taskLabel } from "./model/task-label";
import { useTasksDataStore } from "./model/tasks-data-store";
import { TaskCheck } from "./task-check";
import { TaskDate } from "./task-date";

interface TaskRowProps {
  entry: TaskEntry;
  today: string;
  spaceName?: string;
}

export function TaskRow({ entry, today, spaceName }: TaskRowProps) {
  const key = taskKey(entry);
  const pending = useTasksDataStore((state) => state.pending[key]);
  const setDone = useTasksDataStore((state) => state.setDone);
  const setDate = useTasksDataStore((state) => state.setDate);
  const done = pending?.done ?? entry.done;
  const date = pending?.date !== undefined ? pending.date : entry.date;
  const label = taskLabel(entry);
  const pageTitle = entry.page.title || "Untitled";

  return (
    <li className={`tk-row${done ? " tk-row-done" : ""}`} data-task-row={key} tabIndex={0} aria-label={label}>
      <TaskCheck checked={done} ticking={pending?.done === true} label={`Done: ${label}`} onToggle={() => void setDone(entry, !done)} />
      <div className="tk-main">
        <span className="tk-text">{label}</span>
        <div className="tk-meta">
          <button type="button" className="tk-page" data-task-action="open" title={`Open ${pageTitle}`} onClick={() => void openTaskPage(entry.page)}>
            <NodeIcon icon={iconFromValue(entry.page.icon, Note01Icon)} size={13} emojiClassName="tk-emoji" />
            <span className="tk-page-name">{pageTitle}</span>
          </button>
          {spaceName && <span className="tk-space">{spaceName}</span>}
        </div>
      </div>
      <TaskDate date={date} today={today} done={done} onPick={(picked) => void setDate(entry, picked)} />
    </li>
  );
}
