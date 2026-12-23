import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import type { Space } from "../../lib/types";
import type { TaskSection } from "./model/group-tasks";
import { taskKey } from "./model/task-label";
import { TaskRow } from "./task-row";

interface TaskSectionViewProps {
  section: TaskSection;
  today: string;
  spaces: Space[] | null;
}

const PAGE_SIZE = 100;

export function TaskSectionView({ section, today, spaces }: TaskSectionViewProps) {
  const [folded, setFolded] = useState(section.id === "done");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const hidden = section.entries.length - limit;

  return (
    <section className={`tk-section tk-section-${section.id}`}>
      <h2>
        <button type="button" className="tk-section-head" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
          <HugeiconsIcon className="tk-section-arrow" icon={ArrowRight01Icon} size={13} strokeWidth={2} />
          <span>{section.title}</span>
          <span className="tk-section-count">{section.entries.length}</span>
        </button>
      </h2>
      {!folded && (
        <ul className="tk-list">
          {section.entries.slice(0, limit).map((entry) => (
            <TaskRow key={taskKey(entry)} entry={entry} today={today} spaceName={spaces?.find((space) => space.id === entry.page.space_id)?.name} />
          ))}
        </ul>
      )}
      {!folded && hidden > 0 && (
        <button type="button" className="tk-more" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Show {Math.min(hidden, PAGE_SIZE)} more
        </button>
      )}
    </section>
  );
}
