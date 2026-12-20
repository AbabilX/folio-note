import { invoke } from "@tauri-apps/api/core";
import type { AutoBackupState, ExportDone, RestorePreview } from "./backup-types";

export const backupApi = {
  exportAll: () => invoke<ExportDone | null>("export_all_markdown"),
  backupNow: () => invoke<string | null>("backup_now"),
  pickRestore: () => invoke<RestorePreview | null>("pick_backup_to_restore"),
  restore: (path: string) => invoke<void>("restore_from_backup", { path }),
  restart: () => invoke<void>("restart_app"),
  autoState: () => invoke<AutoBackupState>("get_auto_backup"),
  chooseFolder: () => invoke<AutoBackupState | null>("choose_auto_backup_folder"),
  setAuto: (enabled: boolean) => invoke<AutoBackupState>("set_auto_backup_enabled", { enabled }),
};
