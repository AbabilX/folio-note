import { useSettingsStore } from "../../../stores/settings-store";
import { useTasksPageStore } from "../../../stores/tasks-page-store";
import { SECTIONS } from "../../settings/model/sections";
import { THEMES } from "../../settings/model/theme";
import { useSettingsWindow } from "../../settings/settings-window/window-store";
import { createDatabase } from "../../new-item/create-database";
import { newItemParent } from "../../new-item/model/new-item-parent";
import { useTreeStore } from "../../../stores/tree-store";
import type { PaletteCommand, PaletteContext } from "./palette-command";

const OPEN_TASKS: PaletteCommand = {
  id: "open-tasks",
  label: "Open Tasks",
  group: "General",
  shortcut: "toggle-tasks",
  run: () => useTasksPageStore.getState().openTasks(),
};

function createDatabaseHere() {
  const { nodes, targetId } = useTreeStore.getState();
  return createDatabase(newItemParent(nodes, targetId));
}

function databaseCommands({ spaceId }: PaletteContext): PaletteCommand[] {
  if (spaceId === null) return [];
  return [{ id: "new-database", label: "New database", group: "General", run: () => void createDatabaseHere() }];
}

const themeCommands: PaletteCommand[] = THEMES.map((theme) => ({
  id: `theme-${theme.id}`,
  label: `Change theme to ${theme.name}`,
  group: "Theme",
  run: () => useSettingsStore.getState().update("theme", theme.id),
}));

const settingsCommands: PaletteCommand[] = SECTIONS.map((section) => ({
  id: `settings-${section.id}`,
  label: `Open settings: ${section.name}`,
  group: "Settings",
  run: () => useSettingsWindow.getState().show(section.id),
}));

export function appCommands(context: PaletteContext): PaletteCommand[] {
  return [OPEN_TASKS, ...databaseCommands(context), ...themeCommands, ...settingsCommands];
}
