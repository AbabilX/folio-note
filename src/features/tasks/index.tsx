import { useState, type KeyboardEvent } from "react";
import { LiquidFill } from "../../components/liquid-fill";
import { useSpacesStore } from "../../stores/spaces-store";
import { groupTasks } from "./model/group-tasks";
import { matchesSearch, taskKey } from "./model/task-label";
import { useTasksDataStore } from "./model/tasks-data-store";
import { QuickAddBox } from "./quick-add-box";
import { TaskSectionView } from "./task-section";
import { TasksEmpty } from "./tasks-empty";
import { TasksHeader } from "./tasks-header";
import { TasksToolbar } from "./tasks-toolbar";
import { useListKeys } from "./use-list-keys";
import { useToday } from "./use-today";
import { useWantedSpace } from "./use-wanted-space";
import "./tasks.css";
import "./task-row.css";

export function TasksView() {
  const today = useToday();
  const spaceId = useWantedSpace();
  const spaces = useSpacesStore((state) => state.spaces);
  const entries = useTasksDataStore((state) => state.entries);
  const pending = useTasksDataStore((state) => state.pending);
  const loaded = useTasksDataStore((state) => state.loadedSpace === spaceId);
  const error = useTasksDataStore((state) => state.error);
  const load = useTasksDataStore((state) => state.load);
  const [query, setQuery] = useState("");
  const { listRef, onKeyDown, onFocus, focusFirst } = useListKeys(entries);

  const moved = entries.map((entry) => {
    const date = pending[taskKey(entry)]?.date;
    return date === undefined ? entry : { ...entry, date };
  });
  const sections = loaded ? groupTasks(moved.filter((entry) => matchesSearch(entry, query)), today) : [];

  function goToList(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    focusFirst();
  }

  return (
    <div className="tk-view">
      <TasksHeader />
      <div className="tk-scroll">
        <div className="tk-body">
          <h1>Tasks</h1>
          <div onKeyDown={goToList}>
            <QuickAddBox today={today} />
            <TasksToolbar query={query} onQuery={setQuery} />
          </div>
          {error && (
            <p className="tk-error" role="alert">
              Could not load tasks.{" "}
              <button type="button" onClick={() => spaceId !== undefined && void load(spaceId)}>
                Try again
              </button>
            </p>
          )}
          {!loaded && !error && <LiquidFill label="Loading tasks" />}
          <div ref={listRef} onKeyDown={onKeyDown} onFocus={onFocus}>
            {sections.map((section) => (
              <TaskSectionView key={section.id} section={section} today={today} spaces={spaceId === null ? spaces : null} />
            ))}
          </div>
          {loaded && <TasksEmpty sections={sections} searching={query.trim() !== ""} />}
        </div>
      </div>
    </div>
  );
}
