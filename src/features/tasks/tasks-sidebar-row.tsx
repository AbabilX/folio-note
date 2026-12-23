import { CheckmarkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect } from "react";
import { useShortcutLabel } from "../../lib/shortcuts/use-shortcut-label";
import { useTasksPageStore } from "../../stores/tasks-page-store";
import { useLiveSyncStore } from "../live-sync/live-sync-store";
import { countDue } from "./model/group-tasks";
import { useTasksDataStore } from "./model/tasks-data-store";
import { useToday } from "./use-today";
import { useWantedSpace } from "./use-wanted-space";
import "./tasks-sidebar-row.css";

const MOST_SHOWN = 99;

function useTasksLoader(open: boolean) {
  const spaceId = useWantedSpace();
  const tick = useLiveSyncStore((state) => state.tick);
  const load = useTasksDataStore((state) => state.load);

  useEffect(() => {
    if (spaceId !== undefined) void load(spaceId);
  }, [spaceId, tick, open, load]);

  return spaceId;
}

export function TasksSidebarRow() {
  const open = useTasksPageStore((state) => state.open);
  const toggleTasks = useTasksPageStore((state) => state.toggleTasks);
  const keys = useShortcutLabel("toggle-tasks");
  const today = useToday();
  const spaceId = useTasksLoader(open);
  const due = useTasksDataStore((state) => (state.loadedSpace === spaceId ? countDue(state.entries, today) : 0));

  return (
    <button type="button" className={`sb-quick-row${open ? " sb-quick-row-active" : ""}`} aria-pressed={open} title={keys ? `Tasks (${keys})` : "Tasks"} onClick={toggleTasks}>
      <span className="sb-quick-icon" aria-hidden="true">
        <HugeiconsIcon icon={CheckmarkSquare02Icon} size={16} strokeWidth={1.6} />
      </span>
      <span className="sb-quick-label">Tasks</span>
      {due > 0 && (
        <span className="tk-badge" aria-label={`${due} due`}>
          {due > MOST_SHOWN ? `${MOST_SHOWN}+` : due}
        </span>
      )}
    </button>
  );
}
