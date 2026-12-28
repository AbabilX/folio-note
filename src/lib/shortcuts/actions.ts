export const SHORTCUT_GROUPS = ["General", "Layout", "Page", "Editor"] as const;

export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number];

export const SHORTCUT_ACTIONS = [
  { id: "quick-switcher", label: "Search the current space", group: "General", defaultCombo: "Mod+K" },
  { id: "switch-space", label: "Switch space", group: "General", defaultCombo: "Mod+Shift+K" },
  { id: "open-settings", label: "Open settings", group: "General", defaultCombo: "Mod+," },
  { id: "new-page", label: "New page", group: "General", defaultCombo: "Mod+N" },
  { id: "new-folder", label: "New folder", group: "General", defaultCombo: "Mod+Shift+N" },
  { id: "new-from-template", label: "New page from a template…", group: "General", defaultCombo: "Mod+Alt+N" },
  { id: "open-daily-note", label: "Open today's daily note", group: "General", defaultCombo: "Mod+Shift+D" },
  { id: "lock-now", label: "Lock Folio Note now (when the PIN lock is on)", group: "General", defaultCombo: "Mod+Shift+L" },
  { id: "toggle-sidebar", label: "Show or hide the sidebar", group: "Layout", defaultCombo: "Mod+B" },
  { id: "toggle-agent-panel", label: "Open and focus the agent panel", group: "Layout", defaultCombo: "Mod+L" },
  { id: "toggle-file-map", label: "Show or hide the file map", group: "Layout", defaultCombo: "Mod+Shift+M" },
  { id: "toggle-tasks", label: "Show or hide the Tasks page", group: "Layout", defaultCombo: "Mod+Shift+T" },
  { id: "toggle-side-pane", label: "Show or hide the side pane", group: "Layout", defaultCombo: "Mod+\\" },
  { id: "close-side-tab", label: "Close the tab of the focused pane (while split)", group: "Layout", defaultCombo: "Mod+W" },
  { id: "duplicate-page", label: "Duplicate the open page", group: "Page", defaultCombo: "Mod+D" },
  { id: "rename-page", label: "Rename the open page", group: "Page", defaultCombo: "Mod+Shift+R" },
  { id: "move-page", label: "Move the open page to…", group: "Page", defaultCombo: "Mod+Shift+P" },
  { id: "open-page-in-tab", label: "Open the page in a new side tab", group: "Page", defaultCombo: "Mod+Shift+Enter" },
  { id: "copy-page-link", label: "Copy a link to the open page", group: "Page", defaultCombo: "Mod+Alt+L" },
  { id: "find-in-page", label: "Find in the open page", group: "Editor", defaultCombo: "Mod+F" },
  { id: "find-next", label: "Go to the next match", group: "Editor", defaultCombo: "Mod+G" },
  { id: "find-previous", label: "Go to the previous match", group: "Editor", defaultCombo: "Mod+Shift+G" },
  { id: "find-replace", label: "Find and replace in the open page", group: "Editor", defaultCombo: "Mod+Alt+F" },
  { id: "inline-ai-edit", label: "Edit the selection with AI", group: "Editor", defaultCombo: "Mod+J" },
] as const;

export type ShortcutActionId = (typeof SHORTCUT_ACTIONS)[number]["id"];

export interface ShortcutAction {
  id: ShortcutActionId;
  label: string;
  group: ShortcutGroup;
  defaultCombo: string;
}

export function findAction(id: string): ShortcutAction | undefined {
  return SHORTCUT_ACTIONS.find((action) => action.id === id);
}
