import type { databases } from "../../../lib/api-databases";
import type { notes } from "../../../lib/api-notes";

type DatabaseCalls = "get" | "setValue" | "addField" | "updateField" | "moveField" | "deleteField" | "addView" | "updateView" | "moveView" | "deleteView";
type NoteCalls = "createNode" | "duplicateNode" | "trashNode" | "moveNode" | "renameNode" | "getPageProperties" | "setPageProperties";

export interface StoreDeps {
  databases: Pick<typeof databases, DatabaseCalls>;
  notes: Pick<typeof notes, NoteCalls>;
  onError: (error: unknown) => void;
  saveDelay: number;
}
