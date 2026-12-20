import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { useToastStore } from "../../../../stores/toast-store";
import { backupApi } from "./backup-api";
import type { AutoBackupState } from "./backup-types";

export function useAutoBackup() {
  const showToast = useToastStore((state) => state.show);
  const [state, setState] = useState<AutoBackupState | null>(null);

  useEffect(() => {
    if (!isTauri()) return;
    backupApi.autoState().then(setState).catch(() => setState(null));
  }, []);

  async function change(work: () => Promise<AutoBackupState | null>) {
    try {
      const next = await work();
      if (next) setState(next);
    } catch (error) {
      showToast(String(error));
    }
  }

  return {
    state,
    chooseFolder: () => change(backupApi.chooseFolder),
    setEnabled: (enabled: boolean) => change(() => backupApi.setAuto(enabled)),
  };
}
