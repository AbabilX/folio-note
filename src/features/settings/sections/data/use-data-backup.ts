import { useState } from "react";
import { useToastStore } from "../../../../stores/toast-store";
import { backupApi } from "./backup-api";
import { exportDoneText } from "./backup-text";
import type { RestorePreview } from "./backup-types";

type Job = "export" | "backup" | "restore" | null;

export function useDataBackup() {
  const showToast = useToastStore((state) => state.show);
  const [busy, setBusy] = useState<Job>(null);
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [restored, setRestored] = useState(false);

  async function run<Result>(job: Exclude<Job, null>, work: () => Promise<Result>, done: (result: Result) => void) {
    setBusy(job);
    try {
      done(await work());
    } catch (error) {
      showToast(String(error));
    } finally {
      setBusy(null);
    }
  }

  return {
    busy,
    preview,
    restored,
    exportAll: () =>
      run("export", backupApi.exportAll, (result) => {
        if (result) showToast(exportDoneText(result));
      }),
    backupNow: () =>
      run("backup", backupApi.backupNow, (path) => {
        if (path) showToast("Backup saved");
      }),
    pickRestore: () => run("restore", backupApi.pickRestore, setPreview),
    confirmRestore: () =>
      preview &&
      run("restore", () => backupApi.restore(preview.path), () => {
        setPreview(null);
        setRestored(true);
      }),
    cancelRestore: () => setPreview(null),
    restart: () => void backupApi.restart(),
  };
}
