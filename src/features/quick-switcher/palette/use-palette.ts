import { useMemo } from "react";
import { matchCommands, readActionQuery } from "./match-commands";
import type { PaletteCommand } from "./palette-command";
import { paletteCommands } from "./palette-commands";
import { readPaletteContext } from "./read-palette-context";

const NO_COMMANDS: PaletteCommand[] = [];

export function usePalette(query: string, enabled: boolean) {
  const wanted = enabled ? readActionQuery(query) : null;
  const active = wanted !== null;
  const all = useMemo(() => (active ? paletteCommands(readPaletteContext()) : NO_COMMANDS), [active]);
  const commands = useMemo(() => matchCommands(all, wanted ?? ""), [all, wanted]);
  return { active, commands };
}
