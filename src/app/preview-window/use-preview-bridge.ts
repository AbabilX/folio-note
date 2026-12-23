import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { previewApi } from "./preview-api";
import { savedPageTarget } from "./preview-model";

const OPEN_NODE_EVENT = "folio://open-node";

async function openSavedPage(payload: unknown) {
  const target = savedPageTarget(payload);
  if (!target) return;
  const spaces = useSpacesStore.getState();
  await spaces.load();
  if (useSpacesStore.getState().activeSpaceId !== target.spaceId) spaces.switchTo(target.spaceId);
  await useTreeStore.getState().load(target.spaceId);
  useTreeStore.getState().select(target.nodeId);
}

/** Main window side of preview windows: tells Rust which space is shown (the
 *  default place to save) and opens the page once a preview is saved. */
export function usePreviewBridge() {
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);

  useEffect(() => {
    previewApi.reportActiveSpace(activeSpaceId).catch(() => undefined);
  }, [activeSpaceId]);

  useEffect(() => {
    const stop = listen(OPEN_NODE_EVENT, (event) => {
      openSavedPage(event.payload).catch((error) => useToastStore.getState().show(String(error)));
    });
    return () => {
      void stop.then((unlisten) => unlisten());
    };
  }, []);
}
