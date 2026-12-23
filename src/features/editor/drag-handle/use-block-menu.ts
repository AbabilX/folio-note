import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useState } from "react";
import { BLOCK_MENU_EVENT, type BlockMenuRequest } from "./block-menu-request";

export function useBlockMenuRequest(editor: Editor) {
  const [request, setRequest] = useState<BlockMenuRequest | null>(null);
  const close = useCallback(() => setRequest(null), []);

  useEffect(() => {
    const dom = editor.view.dom;
    const show = (event: Event) => setRequest((event as CustomEvent<BlockMenuRequest>).detail);
    dom.addEventListener(BLOCK_MENU_EVENT, show);
    return () => dom.removeEventListener(BLOCK_MENU_EVENT, show);
  }, [editor]);

  useEffect(() => {
    if (!request) return;
    const dismiss = () => setRequest(null);
    window.addEventListener("mousedown", dismiss);
    window.addEventListener("resize", dismiss);
    editor.on("update", dismiss);
    return () => {
      window.removeEventListener("mousedown", dismiss);
      window.removeEventListener("resize", dismiss);
      editor.off("update", dismiss);
    };
  }, [editor, request]);

  return { request, close };
}
