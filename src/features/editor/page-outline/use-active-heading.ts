import type { Editor } from "@tiptap/react";
import { useEffect, useState, type RefObject } from "react";
import { activeHeadingIndex, type OutlineHeading } from "./outline-headings";
import { headingElement } from "./scroll-to-heading";

const READING_LINE = 96;

export function useActiveHeading(editor: Editor, headings: OutlineHeading[], scrollRoot: RefObject<HTMLElement | null>, enabled: boolean) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const root = scrollRoot.current;
    if (!root || !enabled) return;
    let frame = 0;
    function measure() {
      frame = 0;
      const rootTop = root!.getBoundingClientRect().top;
      const tops = headings.map((heading) => (headingElement(editor, heading.position)?.getBoundingClientRect().top ?? 0) - rootTop);
      setActive(activeHeadingIndex(tops, READING_LINE));
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [editor, headings, scrollRoot, enabled]);

  return active;
}
