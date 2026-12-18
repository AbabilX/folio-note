import type { Editor } from "@tiptap/react";
import { indentStep, type OutlineHeading } from "./outline-headings";
import { scrollToHeading } from "./scroll-to-heading";

interface OutlineListProps {
  editor: Editor;
  headings: OutlineHeading[];
  active: number;
}

export function OutlineList({ editor, headings, active }: OutlineListProps) {
  const levels = headings.map((heading) => heading.level);
  return (
    <nav className="outline-panel" aria-label="Page outline">
      <p className="outline-title">Outline</p>
      {headings.length === 0 && <p className="outline-empty">Add a heading to see it here.</p>}
      {headings.map((heading, index) => (
        <button
          key={`${heading.position}:${heading.text}`}
          type="button"
          className={`outline-item${index === active ? " is-active" : ""}`}
          style={{ paddingLeft: 8 + indentStep(heading.level, levels) * 14 }}
          title={heading.text}
          onClick={() => scrollToHeading(editor, heading.position)}
        >
          {heading.text}
        </button>
      ))}
    </nav>
  );
}
