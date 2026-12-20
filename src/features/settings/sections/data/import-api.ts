import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { ImportKind, ImportProgress, ImportSummary, PickedSource } from "./import-types";

export const importApi = {
  pick: (kind: ImportKind) => invoke<PickedSource | null>("pick_import_source", { kind }),
  run: (spaceId: number | null, newSpaceName: string) => invoke<ImportSummary>("run_import", { spaceId, newSpaceName }),
  onProgress: (handle: (progress: ImportProgress) => void) => listen<ImportProgress>("import-progress", (event) => handle(event.payload)),
};
