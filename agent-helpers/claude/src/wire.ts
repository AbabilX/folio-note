import { createInterface } from "node:readline";
import type { AgentEvent, HelperCommand } from "./types";

export function emit(event: AgentEvent): void {
  process.stdout.write(JSON.stringify(event) + "\n");
}

export function readCommands(onCommand: (command: HelperCommand) => void, onClose: () => void): void {
  const lines = createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    if (!line.trim()) return;
    try {
      onCommand(JSON.parse(line) as HelperCommand);
    } catch (error) {
      process.stderr.write(`cairn-claude: bad command: ${String(error)}\n`);
    }
  });
  lines.on("close", onClose);
}

export function keepStdoutForEvents(): void {
  const toStderr = (...parts: unknown[]) => process.stderr.write(parts.map(String).join(" ") + "\n");
  console.log = toStderr;
  console.info = toStderr;
  console.warn = toStderr;
}
