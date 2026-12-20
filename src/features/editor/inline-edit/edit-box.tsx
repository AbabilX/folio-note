import type { Editor } from "@tiptap/react";
import { useEffect, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { currentEditTarget } from "./editor/target-plugin";
import { PhaseBody } from "./phase-body";
import type { useInlineEdit } from "./use-inline-edit";

type InlineEditApi = ReturnType<typeof useInlineEdit>;

const GAP = 6;

function anchorOf(editor: Editor) {
  const target = currentEditTarget(editor);
  if (!target || editor.isDestroyed) return { x: 0, y: 0, height: 0 };
  const start = editor.view.coordsAtPos(target.from);
  const end = editor.view.coordsAtPos(target.to);
  return { x: start.left, y: start.top, height: end.bottom - start.top + GAP };
}

function useAnchor(editor: Editor) {
  const [anchor, setAnchor] = useState(() => anchorOf(editor));
  useEffect(() => {
    const update = () => setAnchor(anchorOf(editor));
    window.addEventListener("scroll", update, true);
    editor.on("transaction", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      editor.off("transaction", update);
    };
  }, [editor]);
  return anchor;
}

export function EditBox({ editor, api }: { editor: Editor; api: InlineEditApi }) {
  const anchor = useAnchor(editor);
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: 420 });
  const phase = api.edit?.phase;

  useEffect(() => {
    if (phase?.kind !== "asking") popupRef.current?.focus();
  }, [phase?.kind, popupRef]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      api.close();
    } else if (event.key === "Enter" && phase?.kind === "ready" && (event.target === popupRef.current || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      api.accept();
    }
  }

  if (!api.edit) return null;
  return createPortal(
    <div ref={popupRef} className="inline-edit-box" style={hiddenStyle} tabIndex={-1} role="dialog" aria-label="Edit with AI" onKeyDown={onKeyDown}>
      <PhaseBody api={api} original={api.edit.range.markdown} />
    </div>,
    document.body,
  );
}
