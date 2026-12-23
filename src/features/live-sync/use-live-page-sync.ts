import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { notes } from "../../lib/api-notes";
import { hasUnsavedChanges, type SaveStatus } from "../editor/hooks/save-scheduler";
import { applyLiveContent, type ChangedSpot } from "./apply-live-content";
import { useLiveSyncStore } from "./live-sync-store";
import { decideReload } from "./reload-decision";

interface LivePageSyncInput {
  editor: Editor;
  pageId: number;
  status: SaveStatus;
  loaded: boolean;
  syncedContent: RefObject<string>;
  saveMine: () => void;
  takeStored: () => void;
}

export function useLivePageSync({ editor, pageId, status, loaded, syncedContent, saveMine, takeStored }: LivePageSyncInput) {
  const tick = useLiveSyncStore((state) => state.tick);
  const conflict = useLiveSyncStore((state) => state.conflicts[pageId]);
  const lastTick = useRef(tick);
  const [changedSpot, setChangedSpot] = useState<ChangedSpot | null>(null);
  const clearChangedSpot = useCallback(() => setChangedSpot(null), []);
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    if (tick === lastTick.current) return;
    lastTick.current = tick;
    if (!loaded) return;
    let cancelled = false;
    notes
      .getPage(pageId)
      .then((page) => {
        if (cancelled || editor.isDestroyed) return;
        const store = useLiveSyncStore.getState();
        const decision = decideReload({
          remoteContent: page.content,
          syncedContent: syncedContent.current,
          hasUnsavedChanges: hasUnsavedChanges(statusRef.current),
        });
        if (decision === "ignore") store.clearConflict(pageId);
        if (decision === "ask") store.setConflict(pageId, page.content);
        if (decision === "reload") showStored(page.content);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [tick, loaded, editor, pageId, syncedContent]);

  function showStored(content: string) {
    setChangedSpot(applyLiveContent(editor, content));
    syncedContent.current = content;
    takeStored();
    useLiveSyncStore.getState().clearConflict(pageId);
  }

  function reload() {
    if (conflict !== undefined) showStored(conflict);
  }

  function keepMine() {
    if (conflict === undefined) return;
    syncedContent.current = conflict;
    useLiveSyncStore.getState().clearConflict(pageId);
    saveMine();
  }

  return { hasConflict: conflict !== undefined, reload, keepMine, changedSpot, clearChangedSpot };
}
