import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { TaskSection } from "./model/group-tasks";

export function TasksEmpty({ sections, searching }: { sections: TaskSection[]; searching: boolean }) {
  if (sections.some((section) => (searching ? true : section.id !== "done"))) return null;

  return (
    <div className="tk-empty">
      <HugeiconsIcon icon={CheckmarkCircle02Icon} size={30} strokeWidth={1.4} />
      <p className="tk-empty-title">{searching ? "Nothing matches your search" : "Nothing due"}</p>
      <p>{searching ? "Try other words." : "Add a task above, or write a to-do in any page."}</p>
    </div>
  );
}
