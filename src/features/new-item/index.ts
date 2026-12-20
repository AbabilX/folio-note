import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { isAppHidden } from "../app-lock/lock-store";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../stores/tree-store";
import { createNewItem, isModalOpen } from "./create-new-item";

function canCreate(): boolean {
  return useTreeStore.getState().spaceId !== null && !isModalOpen();
}

const TRAY_NEW_PAGE_EVENT = "folio://new-page";

function useTrayNewPage() {
  useEffect(() => {
    const stop = listen(TRAY_NEW_PAGE_EVENT, () => {
      if (!canCreate() || isAppHidden()) return;
      void createNewItem("page");
    });
    return () => {
      void stop.then((unlisten) => unlisten());
    };
  }, []);
}

export function useNewItemShortcuts() {
  useTrayNewPage();
  useShortcut("new-page", () => {
    if (!canCreate()) return false;
    createNewItem("page");
  });
  useShortcut("new-folder", () => {
    if (!canCreate()) return false;
    createNewItem("folder");
  });
}
