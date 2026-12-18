import { notes } from "../../../lib/api-notes";
import { usePageReloadStore } from "../../../stores/page-reload-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { useLiveSyncStore } from "../../live-sync";
import type { EditedPageSummary } from "./edit-card";

async function undoOne(page: EditedPageSummary): Promise<boolean> {
  if (page.created) {
    await useTreeStore.getState().trash(page.pageId);
    useLiveSyncStore.getState().bump();
    return true;
  }
  const versions = await notes.listVersions(page.pageId);
  const before = versions.find((version) => version.source === "you");
  if (before) {
    await notes.restoreVersion(before.id);
  } else {
    await notes.savePage(page.pageId, "");
  }
  usePageReloadStore.getState().reload(page.pageId);
  useLiveSyncStore.getState().bump();
  return true;
}

export async function undoEditedPages(pages: EditedPageSummary[]): Promise<boolean> {
  let failed = 0;
  for (const page of pages) {
    try {
      await undoOne(page);
    } catch (error) {
      failed += 1;
      useToastStore.getState().show(String(error));
    }
  }
  return failed === 0;
}

export function reviewEditedPage(pageId: number): void {
  useTreeStore.getState().select(pageId);
}
