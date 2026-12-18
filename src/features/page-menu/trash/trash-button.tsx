import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { TrashView } from "./trash-view";
import "./trash.css";

export function TrashButton() {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);

  return (
    <>
      <button
        className={`pm-trash-entry${at ? " pm-trash-entry-open" : ""}`}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setAt(at ? null : { x: box.right + 8, y: box.top });
        }}
      >
        <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.6} />
        <span>Trash</span>
      </button>
      {at && <TrashView at={at} onClose={() => setAt(null)} />}
    </>
  );
}
