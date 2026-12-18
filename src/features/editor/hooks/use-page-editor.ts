import { useEffect, useMemo, useState } from "react";
import { useEditor } from "@tiptap/react";
import { notes } from "../../../lib/api-notes";
import { useToastStore } from "../../../stores/toast-store";
import { parsePageContent } from "../content/parse-page-content";
import { buildExtensions } from "../editor-extensions";
import { createSaveScheduler, type SaveStatus } from "./save-scheduler";

const SAVE_DELAY = 500;

export function usePageEditor(pageId: number, locked: boolean, pickFile: (accept: string) => void) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const scheduler = useMemo(
    () => createSaveScheduler({ delay: SAVE_DELAY, save: (content) => notes.savePage(pageId, content), onStatus: setStatus }),
    [pageId],
  );

  const [extensions] = useState(() => buildExtensions(pickFile));
  const [loaded, setLoaded] = useState(false);
  const editor = useEditor({
    extensions,
    editable: false,
    onUpdate: ({ editor: current }) => scheduler.schedule(JSON.stringify(current.getJSON())),
  });

  useEffect(() => {
    let cancelled = false;
    notes
      .getPage(pageId)
      .then((page) => {
        if (cancelled || editor.isDestroyed) return;
        editor.commands.setContent(parsePageContent(page.content) ?? "", { emitUpdate: false });
        setLoaded(true);
      })
      .catch((error) => useToastStore.getState().show(`Could not open page: ${String(error)}`));
    return () => {
      cancelled = true;
    };
  }, [editor, pageId]);

  useEffect(() => {
    if (loaded && !editor.isDestroyed) editor.setEditable(!locked);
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

  return { editor, status };
}
