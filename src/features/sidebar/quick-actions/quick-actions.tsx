import { useState } from "react";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { useFileMapStore } from "../../../stores/file-map-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { useTreeStore } from "../../../stores/tree-store";
import { openDailyNote } from "../../daily-note";
import { TasksSidebarRow } from "../../tasks/tasks-sidebar-row";
import { TrashDialog } from "../../trash-dialog";
import { Icon } from "../icons";

function withHint(text: string, hint?: string): string {
  return hint ? `${text} (${hint})` : text;
}

export function QuickActions() {
  const create = useTreeStore((state) => state.create);
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const toggleLayout = useLayoutStore((state) => state.toggle);
  const fileMapOpen = useFileMapStore((state) => state.open);
  const toggleMap = useFileMapStore((state) => state.toggleMap);
  const [trashOpen, setTrashOpen] = useState(false);

  const newPageKeys = useShortcutLabel("new-page");
  const dailyKeys = useShortcutLabel("open-daily-note");
  const agentKeys = useShortcutLabel("toggle-agent-panel");
  const fileMapKeys = useShortcutLabel("toggle-file-map");

  return (
    <>
      <nav className="sb-quick" aria-label="Quick actions">
        <button
          type="button"
          className="sb-quick-row"
          title={withHint("New page", newPageKeys)}
          onClick={() => void create(null, "page", "Untitled")}
        >
          <span className="sb-quick-icon" aria-hidden="true">
            <Icon name="newPage" size={16} />
          </span>
          <span className="sb-quick-label">New Page</span>
        </button>
        <button
          type="button"
          className="sb-quick-row"
          title={withHint("Today's daily note", dailyKeys)}
          onClick={() => void openDailyNote()}
        >
          <span className="sb-quick-icon" aria-hidden="true">
            <Icon name="calendar" size={16} />
          </span>
          <span className="sb-quick-label">Today</span>
        </button>
        <TasksSidebarRow />
        <button
          type="button"
          className={`sb-quick-row${rightOpen ? " sb-quick-row-active" : ""}`}
          aria-pressed={rightOpen}
          title={withHint(rightOpen ? "Hide agent" : "Ask agent", agentKeys)}
          onClick={() => toggleLayout("right")}
        >
          <span className="sb-quick-icon" aria-hidden="true">
            <Icon name="agent" size={16} />
          </span>
          <span className="sb-quick-label">Ask Agent</span>
        </button>
        <button
          type="button"
          className={`sb-quick-row${fileMapOpen ? " sb-quick-row-active" : ""}`}
          aria-pressed={fileMapOpen}
          title={withHint("File map", fileMapKeys)}
          onClick={toggleMap}
        >
          <span className="sb-quick-icon" aria-hidden="true">
            <Icon name="fileMap" size={16} />
          </span>
          <span className="sb-quick-label">File Map</span>
        </button>
        <button
          type="button"
          className="sb-quick-row"
          title="Trash"
          onClick={() => setTrashOpen(true)}
        >
          <span className="sb-quick-icon" aria-hidden="true">
            <Icon name="trash" size={16} />
          </span>
          <span className="sb-quick-label">Trash</span>
        </button>
      </nav>
      {trashOpen && <TrashDialog onClose={() => setTrashOpen(false)} />}
    </>
  );
}
