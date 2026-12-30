import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { CopyButton } from "../../rows/copy-block";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { AutoBackupGroup } from "./auto-backup-group";
import { ExportBackupGroup } from "./export-backup-group";
import { ImportGroup } from "./import-group";

export function DataSection() {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    if (!isTauri()) return;
    invoke<string>("data_dir")
      .then(setPath)
      .catch(() => setPath(null));
  }, []);

  return (
    <>
      <Group title="Storage" note="Your notes, pages and files stay on this computer. A page or folder is sent only when you press Share, and then only what the Share window lists.">
        <Row label="Notes folder" description={path ?? "Only shown in the Folio Note app."}>
          {path && <CopyButton text={path} />}
        </Row>
      </Group>
      {isTauri() && <ImportGroup />}
      {isTauri() && <ExportBackupGroup />}
      {isTauri() && <AutoBackupGroup />}
    </>
  );
}
