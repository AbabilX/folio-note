import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTasksPageStore, type TaskScope } from "../../stores/tasks-page-store";

const SCOPES: { id: TaskScope; label: string }[] = [
  { id: "space", label: "This space" },
  { id: "all", label: "All spaces" },
];

export function TasksToolbar({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  const scope = useTasksPageStore((state) => state.scope);
  const setScope = useTasksPageStore((state) => state.setScope);

  return (
    <div className="tk-toolbar">
      <div className="tk-scope" role="group" aria-label="Which tasks">
        {SCOPES.map((item) => (
          <button type="button" key={item.id} aria-pressed={scope === item.id} onClick={() => setScope(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <label className="tk-search">
        <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.8} />
        <input
          value={query}
          aria-label="Search tasks"
          placeholder="Search tasks"
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onQuery("");
          }}
        />
      </label>
    </div>
  );
}
