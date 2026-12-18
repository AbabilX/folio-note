import { LeftToRightListDashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useState, type RefObject } from "react";
import { OutlineList } from "./outline-list";
import { useActiveHeading } from "./use-active-heading";
import { useOutlineHeadings } from "./use-outline-headings";
import "./page-outline.css";

const OPEN_KEY = "folio-outline-open";

function readOpen(): boolean {
  return localStorage.getItem(OPEN_KEY) === "1";
}

export function PageOutline({ editor, scrollRoot }: { editor: Editor; scrollRoot: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(readOpen);
  const headings = useOutlineHeadings(editor);
  const active = useActiveHeading(editor, headings, scrollRoot, open);

  function toggle() {
    localStorage.setItem(OPEN_KEY, open ? "0" : "1");
    setOpen(!open);
  }

  return (
    <>
      <button
        type="button"
        className={`outline-toggle${open ? " is-open" : ""}`}
        title={open ? "Hide outline" : "Show outline"}
        aria-pressed={open}
        onClick={toggle}
      >
        <HugeiconsIcon icon={LeftToRightListDashIcon} size={16} />
      </button>
      {open && <OutlineList editor={editor} headings={headings} active={active} />}
    </>
  );
}
