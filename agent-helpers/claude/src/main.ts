import { handle } from "./commands";
import { emit, keepStdoutForEvents, readCommands } from "./wire";

keepStdoutForEvents();

let chain: Promise<void> = Promise.resolve();

readCommands(
  (command) => {
    if (command.type === "answer_permission" || command.type === "cancel" || command.type === "set_access_mode" || command.type === "reset_allowed") {
      void handle(command).catch(report);
      return;
    }
    chain = chain.then(() => handle(command)).catch(report);
  },
  () => process.exit(0),
);

function report(error: unknown): void {
  emit({ type: "notice", text: `Folio Note's Claude helper hit an error: ${String((error as Error)?.message ?? error)}` });
}
