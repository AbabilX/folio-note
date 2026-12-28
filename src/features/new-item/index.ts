import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { isAppHidden } from "../app-lock/lock-store";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../stores/tree-store";
import { createNewItem, isModalOpen } from "./create-new-item";
import { openTemplatePicker } from "./from-template/picker-store";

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
  useShortcut("new-page", (event) => {
    if (!canCreate()) return false;
    if (!event.repeat) void createNewItem("page");
  });
  useShortcut("new-from-template", () => {
    if (!canCreate()) return false;
    openTemplatePicker();
  });
  useShortcut("new-folder", (event) => {
    if (!canCreate()) return false;
    if (!event.repeat) void createNewItem("folder");
  });
}

export { TemplatePicker } from "./from-template/template-picker";
export { openTemplatePicker } from "./from-template/picker-store";
