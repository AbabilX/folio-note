import { notes } from "../../../lib/api-notes";
import { usePageReloadStore } from "../../../stores/page-reload-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";

export async function restoreVersion(pageId: number, versionId: number): Promise<boolean> {
  const reload = usePageReloadStore.getState().reload;
  reload(pageId);
  try {
    await notes.restoreVersion(versionId);
    reload(pageId);
    const spaceId = useTreeStore.getState().spaceId;
    if (spaceId !== null) await useTreeStore.getState().load(spaceId);
    useToastStore.getState().show("Version restored");
    return true;
  } catch (error) {
    useToastStore.getState().show(String(error));
    return false;
  }
}
