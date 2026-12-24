import { appCommands } from "./app-commands";
import { pageCommands } from "./page-commands";
import type { PaletteCommand, PaletteContext } from "./palette-command";
import { shortcutCommands } from "./shortcut-commands";

export function paletteCommands(context: PaletteContext): PaletteCommand[] {
  return [...shortcutCommands(context), ...pageCommands(context.page), ...appCommands(context)];
}
