import { useCallback, useState, type MouseEvent } from "react";
import type { Editor } from "@tiptap/react";

export function useMenuPoint(editor: Editor, getPos: () => number | undefined) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);

  function openMenu(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const position = getPos();
    if (editor.isEditable && typeof position === "number") editor.commands.setNodeSelection(position);
    setPoint({ x: event.clientX, y: event.clientY });
  }

  const closeMenu = useCallback(() => setPoint(null), []);
  return { point, openMenu, closeMenu };
}
