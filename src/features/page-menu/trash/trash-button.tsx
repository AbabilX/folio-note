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
        className="sb-bar-button"
        title="Trash"
        aria-label="Trash"
        onClick={() => setOpen(true)}
      >
        <HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={1.6} />
      </button>
      {open && <TrashDialog onClose={() => setOpen(false)} />}
    </>
  );
}
