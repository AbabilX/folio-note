import type { ShortcutActionId } from "../../../lib/shortcuts/actions";
import type { TreeNode } from "../../../lib/types";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  shortcut?: ShortcutActionId;
  run: () => unknown;
}

export interface PaletteContext {
  spaceId: number | null;
  page: TreeNode | null;
  lockEnabled: boolean;
  sideOpen: boolean;
  findOpen: boolean;
}
