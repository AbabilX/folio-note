import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { PanelToggles, SidebarToggleWhenHidden } from "../../app/topbar";
import { useTasksPageStore } from "../../stores/tasks-page-store";
import { useSplitHeader } from "../split-view";

export function TasksHeader() {
  const { split } = useSplitHeader();
  const closeTasks = useTasksPageStore((state) => state.closeTasks);

  return (
    <header className="topbar" data-tauri-drag-region>
      {!split && <SidebarToggleWhenHidden />}
      <div className="topbar-space" data-tauri-drag-region />
      <button type="button" className="topbar-button" title="Close Tasks" aria-label="Close Tasks" onClick={closeTasks}>
        <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.6} />
      </button>
      {!split && <PanelToggles />}
    </header>
  );
}
