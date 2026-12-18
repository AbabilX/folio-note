import { useEffect } from "react";
import { useSettingsStore } from "../../../stores/settings-store";
import { useTreeStore } from "../../../stores/tree-store";

const OPEN_FOLDERS_KEY = "folio-open-folders";

function readOpenFolders(): number[] {
  try {
    const value = JSON.parse(localStorage.getItem(OPEN_FOLDERS_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id) => typeof id === "number") : [];
  } catch {
    return [];
  }
}

export function useRememberFolders() {
  const openFolders = useTreeStore((state) => state.openFolders);

  useEffect(() => {
    if (useSettingsStore.getState().foldersOnStart === "remember") {
      useTreeStore.setState({ openFolders: readOpenFolders() });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(OPEN_FOLDERS_KEY, JSON.stringify(openFolders));
  }, [openFolders]);
}
