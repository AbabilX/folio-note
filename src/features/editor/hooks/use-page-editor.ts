import { useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "@tiptap/react";
import { notes } from "../../../lib/api-notes";
import { useToastStore } from "../../../stores/toast-store";
import { buildExtensions } from "../editor-extensions";
import { editorContent, isUndoThatEmptiesPage, setPageLocked, showStoredPage } from "./page-load";
import { createSaveScheduler, type SaveStatus } from "./save-scheduler";

const SAVE_DELAY = 500;

export function usePageEditor(pageId: number, locked: boolean, pickFile: (accept: string) => void) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const syncedContent = useRef("");
  const openedWithContent = useRef(false);
  const scheduler = useMemo(
    () => createSaveScheduler({ delay: SAVE_DELAY, save: (content) => saveKeepingSynced(content), onStatus: setStatus }),
    [pageId],
  );

  async function saveKeepingSynced(content: string) {
    const previous = syncedContent.current;
    syncedContent.current = content;
    try {
      await notes.savePage(pageId, content);
    } catch (error) {
      syncedContent.current = previous;
      throw error;
    }
  }

  const [extensions] = useState(() => buildExtensions(pickFile));
  const [loaded, setLoaded] = useState(false);
  const editor = useEditor({
    extensions,
    editable: false,
    onUpdate: ({ editor: current, transaction }) => {
      if (isUndoThatEmptiesPage(current, transaction, openedWithContent.current)) return;
      scheduler.schedule(editorContent(current));
    },
  });

  useEffect(() => {
    let cancelled = false;
    notes
      .getPage(pageId)
      .then((page) => {
        if (cancelled || editor.isDestroyed) return;
        showStoredPage(editor, page.content, scheduler);
        openedWithContent.current = !editor.isEmpty;
        syncedContent.current = page.content;
        setLoaded(true);
      })
      .catch((error) => useToastStore.getState().show(`Could not open page: ${String(error)}`));
    return () => {
      cancelled = true;
    };
  }, [editor, pageId, scheduler]);

  useEffect(() => {
    if (loaded && !editor.isDestroyed) setPageLocked(editor, locked);
  }, [editor, loaded, locked]);

  useEffect(() => {
    const saveNow = () => void scheduler.flush();
    window.addEventListener("pagehide", saveNow);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      saveNow();
    };
  }, [scheduler]);

  useEffect(() => {
    if (status === "error") useToastStore.getState().show("Could not save this page");
  }, [status]);

  return { editor, status, loaded, syncedContent };
}
