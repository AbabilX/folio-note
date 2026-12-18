import { type KeyboardEvent, useState } from "react";
import { useAgentStore } from "../../../stores/agent-store";
import { type CommandChoice, commandsFor, matchingCommands, slashQuery } from "../model/slash-commands";

export function useCommandPicker(text: string, setText: (text: string) => void) {
  const session = useAgentStore((state) => state.session);
  const [closedFor, setClosedFor] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const query = slashQuery(text);
  const commands = query === null ? [] : matchingCommands(commandsFor(session), query);
  const open = query !== null && closedFor !== text && commands.length > 0;

  function track() {
    setActiveIndex(0);
  }

  function choose(command: CommandChoice) {
    setText(`/${command.name} `);
    setClosedFor(null);
  }

  function onKeyDown(event: KeyboardEvent): boolean {
    if (!open) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + step + commands.length) % commands.length);
    } else if ((event.key === "Enter" || event.key === "Tab") && commands[activeIndex]) {
      choose(commands[activeIndex]);
    } else if (event.key === "Escape") {
      setClosedFor(text);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  return { open, commands, activeIndex: Math.min(activeIndex, Math.max(commands.length - 1, 0)), track, choose, onKeyDown };
}
