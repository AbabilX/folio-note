import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { notes } from "../../lib/api-notes";
import type { SaveStatus } from "../editor/hooks/save-scheduler";
import { applyLiveContent, type ChangedSpot } from "./apply-live-content";
import { useLiveSyncStore } from "./live-sync-store";
import { decideReload } from "./reload-decision";

interface LivePageSyncInput {
  editor: Editor;
  pageId: number;
  status: SaveStatus;
  loaded: boolean;
  syncedContent: RefObject<string>;
}

function hasUnsavedChanges(status: SaveStatus): boolean {
  return status === "pending" || status === "saving" || status === "error";
}

export function useLivePageSync({ editor, pageId, status, loaded, syncedContent }: LivePageSyncInput) {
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
        if (decision === "reload") {
          setChangedSpot(applyLiveContent(editor, page.content));
          syncedContent.current = page.content;
          store.clearConflict(pageId);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [tick, loaded, editor, pageId, syncedContent]);

  function reload() {
    if (conflict === undefined) return;
    setChangedSpot(applyLiveContent(editor, conflict));
    syncedContent.current = conflict;
    useLiveSyncStore.getState().clearConflict(pageId);
  }

  function keepMine() {
    if (conflict === undefined) return;
    syncedContent.current = conflict;
    useLiveSyncStore.getState().clearConflict(pageId);
  }

  return { hasConflict: conflict !== undefined, reload, keepMine, changedSpot, clearChangedSpot };
}
