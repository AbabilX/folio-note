import { HugeiconsIcon } from "@hugeicons/react";
import { CommandLineIcon } from "@hugeicons/core-free-icons";
import type { CommandChoice } from "../model/slash-commands";

interface CommandPickerProps {
  commands: CommandChoice[];
  activeIndex: number;
  choose: (command: CommandChoice) => void;
}

export function CommandPicker({ commands, activeIndex, choose }: CommandPickerProps) {
  return (
    <div className="ap-popover ap-mentions" role="listbox" aria-label="Commands">
      {commands.map((command, index) => (
        <button
          key={command.name}
          type="button"
          role="option"
          aria-selected={index === activeIndex}
          className={`ap-mention ap-command${index === activeIndex ? " ap-mention-on" : ""}`}
          onMouseDown={(event) => {
            event.preventDefault();
            choose(command);
          }}
        >
          <HugeiconsIcon icon={CommandLineIcon} size={14} strokeWidth={1.7} />
          <span className="ap-command-name">/{command.name}</span>
          {command.description && <span className="ap-command-about">{command.description}</span>}
        </button>
      ))}
    </div>
  );
}
