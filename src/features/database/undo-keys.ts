import type { KeyboardEvent } from "react";
import { IS_MAC } from "../../lib/shortcuts/platform";
import { useDatabaseStore } from "./store";
import { gridCommand } from "./table/model/grid-keys";

const TYPING_FIELDS = "input, textarea, select";

export function handleUndoKeys(event: KeyboardEvent<HTMLElement>, databaseId: number) {
  const target = event.target as HTMLElement;
  if (!event.currentTarget.contains(target) || target.matches(TYPING_FIELDS)) return;
  const command = gridCommand(event.nativeEvent, IS_MAC);
  if (command?.type !== "undo" && command?.type !== "redo") return;
  event.preventDefault();
  event.stopPropagation();
  useDatabaseStore.getState()[command.type](databaseId);
}
