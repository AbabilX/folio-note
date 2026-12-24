import { SHORTCUT_ACTIONS, type ShortcutActionId } from "../../../lib/shortcuts/actions";
import { hasRunner, runShortcutAction } from "../../../lib/shortcuts/runners";
import type { PaletteCommand, PaletteContext } from "./palette-command";

type Fits = (context: PaletteContext) => boolean;

const hasSpace: Fits = (context) => context.spaceId !== null;
const hasPage: Fits = (context) => context.page !== null;
const hasFindBar: Fits = (context) => context.page !== null && context.findOpen;

const FITS: Partial<Record<ShortcutActionId, Fits>> = {
  "quick-switcher": () => false,
  "toggle-tasks": () => false,
  "new-page": hasSpace,
  "new-folder": hasSpace,
  "new-from-template": hasSpace,
  "open-daily-note": hasSpace,
  "lock-now": (context) => context.lockEnabled,
  "close-side-tab": (context) => context.sideOpen,
  "duplicate-page": hasPage,
  "rename-page": hasPage,
  "move-page": hasPage,
  "open-page-in-tab": hasPage,
  "copy-page-link": hasPage,
  "find-in-page": hasPage,
  "find-replace": hasPage,
  "find-next": hasFindBar,
  "find-previous": hasFindBar,
  "inline-ai-edit": (context) => context.page !== null && !context.page.locked,
};

export function shortcutCommands(context: PaletteContext): PaletteCommand[] {
  return SHORTCUT_ACTIONS.filter((action) => hasRunner(action.id) && (FITS[action.id]?.(context) ?? true)).map((action) => ({
    id: action.id,
    label: action.label,
    group: action.group,
    shortcut: action.id,
    run: () => runShortcutAction(action.id),
  }));
}
