import { useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "@tiptap/react";
import { notes } from "../../../lib/api-notes";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { useToastStore } from "../../../stores/toast-store";
import { buildExtensions } from "../editor-extensions";
import { editorContent, isUndoThatEmptiesPage, setPageLocked, showStoredPage } from "./page-load";
import { registerPendingSave } from "./pending-saves";
import { savePageBody } from "./save-page-body";
import { createSaveScheduler, type SaveResult, type SaveStatus } from "./save-scheduler";

const SAVE_DELAY = 500;
const REPLACED_MESSAGE = "Your text was saved over a newer change. The other text is in the page history.";

export function usePageEditor(pageId: number, locked: boolean, pickFile: (accept: string) => void) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const syncedContent = useRef("");
  const openedWithContent = useRef(false);
  const closing = useRef(false);
  const scheduler = useMemo(
    () => createSaveScheduler({ delay: SAVE_DELAY, save: (content) => saveKeepingSynced(content), onStatus: setStatus }),
    [pageId],
  );

  async function saveKeepingSynced(content: string): Promise<SaveResult> {
    const save = (body: string, expected: string | null) => notes.savePage(pageId, body, expected);
    const outcome = await savePageBody({ content, synced: syncedContent, closing: closing.current, save });
    if (outcome.kind === "conflict") {
      useLiveSyncStore.getState().setConflict(pageId, outcome.newer);
      return "conflict";
    }
    if (outcome.kind === "replaced") useToastStore.getState().show(REPLACED_MESSAGE);
    useLiveSyncStore.getState().clearConflict(pageId);
    return "saved";
  }

  function saveMine() {
    scheduler.schedule(editorContent(editor));
    void scheduler.flush();
  }

  function takeStored() {
    scheduler.adopt(editorContent(editor));
  }

  const [extensions] = useState(() => buildExtensions(pickFile, pageId));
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

  useEffect(() => registerPendingSave(scheduler.flush), [scheduler]);

  useEffect(() => {
    const saveNow = () => {
      closing.current = true;
      void scheduler.flush();
    };
    closing.current = false;
    window.addEventListener("pagehide", saveNow);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      saveNow();
    };
  }, [scheduler]);

  useEffect(() => {
    if (status === "error") useToastStore.getState().show("Could not save this page");
  }, [status]);

  return { editor, status, loaded, syncedContent, saveMine, takeStored };
}
