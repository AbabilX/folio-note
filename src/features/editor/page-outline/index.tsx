import { LeftToRightListDashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useCallback, useState, type RefObject } from "react";
import { useCloseOnEscape } from "./outline-escape";
import { OutlineList } from "./outline-list";
import { useActiveHeading } from "./use-active-heading";
import { useOutlineHeadings } from "./use-outline-headings";
import "./page-outline.css";

export function PageOutline({ editor, scrollRoot }: { editor: Editor; scrollRoot: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const headings = useOutlineHeadings(editor);
  const active = useActiveHeading(editor, headings, scrollRoot, open);

  const close = useCallback(() => setOpen(false), []);
  useCloseOnEscape(open, close);

  return (
    <>
      <button
        type="button"
        className={`outline-toggle${open ? " is-open" : ""}`}
        title={open ? "Hide outline" : "Show outline"}
        aria-pressed={open}
        onClick={() => setOpen(!open)}
      >
        <HugeiconsIcon icon={LeftToRightListDashIcon} size={16} />
      </button>
      {open && <OutlineList editor={editor} headings={headings} active={active} />}
    </>
  );
}
