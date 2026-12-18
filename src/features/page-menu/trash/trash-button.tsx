import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { TrashDialog } from "../../trash-dialog";
import "./trash.css";

export function TrashButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className={`pm-trash-entry${open ? " pm-trash-entry-open" : ""}`}
        onClick={() => setOpen(true)}
      >
        <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.6} />
        <span>Trash</span>
      </button>
      {open && <TrashDialog onClose={() => setOpen(false)} />}
    </>
  );
}
