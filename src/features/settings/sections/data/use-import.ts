import { useState } from "react";
import { useSpacesStore } from "../../../../stores/spaces-store";
import { useToastStore } from "../../../../stores/toast-store";
import { useTreeStore } from "../../../../stores/tree-store";
import { importApi } from "./import-api";
import { importDoneText } from "./import-text";
import type { ImportKind, ImportProgress, PickedSource } from "./import-types";

export type ImportPlace = "new" | "current";

async function showImportedSpace(spaceId: number) {
  await useSpacesStore.getState().load();
  useSpacesStore.getState().switchTo(spaceId);
  await useTreeStore.getState().load(spaceId);
}

export function useImport() {
  const showToast = useToastStore((state) => state.show);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const [picked, setPicked] = useState<PickedSource | null>(null);
  const [place, setPlace] = useState<ImportPlace>("new");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);

  async function pick(kind: ImportKind) {
    try {
      setPicked(await importApi.pick(kind));
    } catch (error) {
      showToast(String(error));
    }
  }

  async function start() {
    if (!picked) return;
    setBusy(true);
    setProgress(null);
    const stopListening = await importApi.onProgress(setProgress);
    try {
      const spaceId = place === "current" ? activeSpaceId : null;
      const summary = await importApi.run(spaceId, picked.name);
      setPicked(null);
      await showImportedSpace(summary.space_id);
      showToast(importDoneText(summary));
    } catch (error) {
      showToast(String(error));
    } finally {
      stopListening();
      setBusy(false);
    }
  }

  return { picked, place, setPlace, busy, progress, canUseCurrent: activeSpaceId !== null, pick, start, cancel: () => setPicked(null) };
}
