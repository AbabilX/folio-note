import { DialogList, DialogRow } from "../../../components/center-dialog";
import { effectiveCombo } from "../../../lib/shortcuts/bindings";
import { formatComboText } from "../../../lib/shortcuts/format";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import { useShortcutsStore } from "../../../stores/shortcuts-store";
import type { PaletteCommand } from "./palette-command";

interface CommandSectionProps {
  commands: PaletteCommand[];
  activeIndex: number;
  onChoose: (command: PaletteCommand) => void;
}

export function CommandSection({ commands, activeIndex, onChoose }: CommandSectionProps) {
  const overrides = useShortcutsStore((state) => state.overrides);
  if (commands.length === 0) return null;

  function keys(command: PaletteCommand) {
    const combo = command.shortcut ? effectiveCombo(overrides, command.shortcut) : null;
    return combo ? formatComboText(combo, IS_MAC) : null;
  }

  return (
    <>
      <div className="cd-section">Actions</div>
      <DialogList>
        {commands.map((command, index) => (
          <DialogRow
            key={command.id}
            title={command.label}
            trailing={
              <span className="qs-command-meta">
                <span className="qs-command-group">{command.group}</span>
                {keys(command) && <kbd className="qs-command-keys">{keys(command)}</kbd>}
              </span>
            }
            selected={index === activeIndex}
            onSelect={() => onChoose(command)}
          />
        ))}
      </DialogList>
    </>
  );
}
